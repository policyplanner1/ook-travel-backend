import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { TravelServiceService } from 'src/app/services/travel-service.service';


@Component({
  selector: 'app-quote',
  templateUrl: './quote.component.html',
  styleUrls: ['./quote.component.css']
})
export class QuoteComponent implements OnInit, OnDestroy {
  private sub?: Subscription;

  pan: string = '';
  isPep: string = 'No';
  isDataFetched: boolean = false;
  showBreakup: boolean = false;
  showUserDetailsForm: boolean = false;

  userDetails: {
    name?: string;
    gender?: string;
    dob?: string;
    nomineeName?: string;
    relationship?: string;
    address?: string;
    email?: string;
  } = {};

  incomingData: any = null;

  /** ✅ GST (18%) of base premium (extraCol1) */
  gstAmount: number = 0;

  /** ✅ Payment URL from response.pTrvPolDtls_inout.loading */
  paymentUrl: string = '';

  constructor(private travelSvc: TravelServiceService) {}

  ngOnInit(): void {
    this.sub = this.travelSvc.quote$().subscribe((data) => {
      console.log('✅ Incoming data from Subject:', data);

      // Read proposal response payload
      this.incomingData = data?.response?.proposalResponse || null;

      // Safely read policy details
      const details = this.incomingData?.pTrvPolDtls_inout;
      const finalPremium = this.toNumber(details?.finalPremium);
      const extraCol1    = this.toNumber(details?.extraCol1); // base premium

      // 🧮 GST = 18% of base premium
      this.gstAmount = this.round2(extraCol1 * 0.18);
      console.log(
        '🧮 GST calc → basePremium(extraCol1):', extraCol1,
        'finalPremium:', finalPremium,
        'GST@18%:', this.gstAmount
      );

      // ✅ Extract payment URL
      const loadingUrl = (details?.loading ?? '').toString().trim();
      if (loadingUrl && /^https?:\/\//i.test(loadingUrl)) {
        this.paymentUrl = loadingUrl;
        console.log('💳 Payment URL:', this.paymentUrl);
      } else {
        this.paymentUrl = '';
        console.warn('⚠️ Payment URL missing/invalid in response.pTrvPolDtls_inout.loading');
      }

      this.isDataFetched = true;
      this.showUserDetailsForm = true;

      // ---- identity mapping (if available) ----
      const ckyc = data?.ckycResponse;
      if (ckyc) {
        this.userDetails.name =
          ckyc.fullName || [ckyc.title, ckyc.firstName, ckyc.middleName, ckyc.lastName].filter(Boolean).join(' ');
        this.userDetails.gender = ckyc.gender;
        this.userDetails.dob = ckyc.dob;
        this.userDetails.email = data?.email;

        const addrParts = [ckyc.building, ckyc.streetname, ckyc.city, ckyc.state, ckyc.pincode].filter(Boolean);
        if (addrParts.length) this.userDetails.address = addrParts.join(', ');
      }

      // If emission also had a request payload
      if (data?.source === 'proposal' && data?.payload) {
        const p = data.payload;
        this.userDetails.email = p.email || this.userDetails.email;
        this.userDetails.dob = p.dob || this.userDetails.dob;
        const addrParts = [p.building, p.streetname, p.city, p.state, p.pincode].filter(Boolean);
        if (addrParts.length) this.userDetails.address = addrParts.join(', ');
      }
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  // Call this on your button: (click)="proceedToPayment()"
  proceedToPayment(): void {
    if (!this.paymentUrl) {
      console.error('❌ No payment URL available to redirect.');
      alert('Payment link is not available. Please try again.');
      return;
    }
    // Redirect to gateway
    window.location.assign(this.paymentUrl);
    // Or to open in a new tab: window.open(this.paymentUrl, '_blank');
  }

  submitForm(form: any): void {
    if (form.invalid) {
      form.control.markAllAsTouched();
      return;
    }
    this.showUserDetailsForm = true;
  }

  openModal(event: Event): void {
    event.preventDefault();
    this.showBreakup = true;
  }

  closeModal(): void {
    this.showBreakup = false;
  }

  issuePolicy(): void {
    console.log('Policy Issued With Details:', this.userDetails, 'GST@18%:', this.gstAmount);
    alert('Policy Issued Successfully!');
  }

  // Helpers
  private toNumber(x: any): number {
    const n = parseFloat((x ?? '').toString().replace(/[^0-9.]/g, '').trim());
    return Number.isFinite(n) ? n : 0;
  }

  private round2(n: number): number {
    return Math.round((n + Number.EPSILON) * 100) / 100;
  }
}
