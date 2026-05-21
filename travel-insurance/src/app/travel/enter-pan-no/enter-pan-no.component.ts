import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { timeout } from 'rxjs/operators';
import { TravelServiceService } from 'src/app/services/travel-service.service';

@Component({
  selector: 'app-enter-pan-no',
  templateUrl: './enter-pan-no.component.html',
  styleUrls: ['./enter-pan-no.component.css']
})
export class EnterPanNoComponent {
  docNumber = '';
  dob = '';
  userPhone = '';
  honeypot = '';

  showDetails = false;
  isDataFetched = false;
  loading = false;
  errorMsg = '';

  // Prefill/display fields
  name = '';
  city = '';
  contact = '';
  birthDate = '';        // yyyy-mm-dd (for <input type="date">)
  departureDate = '';
  arrivalDate = '';
  pincode = '';

  lock: { [key: string]: boolean } = {
    name: false,
    city: false,
    contact: false,
    birthDate: false,
    departureDate: false,
    arrivalDate: false,
    pincode: false,
  };

  // Session/server fields
  UUID = '';
  quote_no = '';
  user_id: string | number = '';
  company_id: string | number = '';
  plan_id: string | number = '';
  gender = '';
  email = '';
  state = '';
  maritalstatus = '';
  streetname = '';
  building = '';
  nomineename = '';

  // 🔹 CKYC person fields
  title = '';
  firstName = '';
  middleName = '';
  lastName = '';
  kycDocNumber = '';
  ckycDobRaw = '';       // <-- store raw DOB like "14-APR-1998"

  constructor(
    private router: Router,
    private api: TravelServiceService
  ) { }

  // ✅ Add these if missing
  benefits = [
    { icon: 'assets/travelImages/coverAll.svg', text: 'Cover all your leisure and business trips within one year' },
    { icon: 'assets/travelImages/airoplane.svg', text: 'Insurance Coverage for entire journey for all modes of transport' },
    { icon: 'assets/travelImages/accident.svg', text: 'Accidental medical expenses, Evacuation and Repatriation cover' },
    { icon: 'assets/travelImages/cancelTrip.svg', text: 'Trip cancellation cover due to Covid-19 and multiple other reason' },
    { icon: 'assets/travelImages/bag.svg', text: 'Baggage delay and loss coverage' }
  ];

  travelFor: 'Self' | 'Family' | 'Group' = 'Self';
  tripType: 'Single Trip' | 'Multi Trip' = 'Single Trip';

  agreePrivacy = false;
  agreeCommunication = false;

  private toISODateForInput(v?: string): string {
    if (!v) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;

    // dd-MMM-yyyy (like 14-APR-1998) → convert to yyyy-mm-dd for <input type="date">
    const m2 = v.match(/^(\d{2})-([A-Za-z]{3})-(\d{4})$/);
    if (m2) {
      const map: Record<string, string> = {
        jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
        jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12'
      };
      const mm = map[m2[2].toLowerCase()] || '01';
      return `${m2[3]}-${mm}-${m2[1]}`;
    }

    // dd/mm/yyyy or dd-mm-yyyy
    const m1 = v.match(/^(\d{2})[\/-](\d{2})[\/-](\d{4})$/);
    if (m1) return `${m1[3]}-${m1[2]}-${m1[1]}`;

    // fallback parse
    const d = new Date(v);
    if (!isNaN(d.getTime())) {
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    }
    return '';
  }

  private setAndLock(field: string, value: any) {
    const v = typeof value === 'string' ? value.trim() : value;
    (this as any)[field] = v || '';
    this.lock[field] = !!v;
  }

  getDetails(form: any) {
    if (this.honeypot?.trim()) return;

    if (form.invalid) {
      form.control.markAllAsTouched();
      this.showDetails = false;
      return;
    }

    // convert yyyy-mm-dd -> dd/mm/yyyy for API
    let formattedDob = '';
    if (this.dob) {
      const [year, month, day] = this.dob.split('-');
      formattedDob = `${day}/${month}/${year}`;
    }

    const payload = {
      docNumber: (this.docNumber || '').toUpperCase().trim(),
      dob: formattedDob,
      userPhone: (this.userPhone || '').trim()
    };

    this.loading = true;
    this.errorMsg = '';
    this.isDataFetched = false;
    this.showDetails = false;

    this.api.fetchTravelUserDetails(payload)
      .pipe(timeout(20000))
      .subscribe({
        next: (res: any) => {
          // ✅ NEW RULE: only proceed if errMsg === "Success"
          const ok = (res?.ckycResponse.errMsg || '') === 'Success';

          if (!ok) {
            const c = res?.ckycResponse;

            // Defensive: if c is missing, still block
            if (!c) {
              this.errorMsg = 'Unable to read CKYC response. Please try again.';
              this.clearPrefillFields();
              this.isDataFetched = false;
              this.showDetails = false;
              return;
            }

            // Prefill
            const fallbackName = [c.title, c.firstName, c.middleName, c.lastName]
              .filter(Boolean).join(' ').trim();
            this.setAndLock('name', c.fullName || fallbackName);
            this.setAndLock('city', c.city);
            this.setAndLock('contact', c.contact || this.userPhone);
            this.setAndLock('birthDate', this.toISODateForInput(c.dob));
            this.setAndLock('departureDate', this.toISODateForInput(res?.departureDate));
            this.setAndLock('arrivalDate', this.toISODateForInput(res?.arrivalDate));
            this.setAndLock('pincode', c.pincode);

            // IDs / session fields
            this.UUID = res?.UUID || '';
            this.quote_no = res?.quote_no || '';
            this.user_id = res?.user_id || '';
            this.company_id = c?.company_id || '';
            this.plan_id = c?.plan_id || '';
            this.gender = c?.gender || '';
            this.email = res?.email || '';
            this.state = c?.state || '';
            this.maritalstatus = c?.maritalstatus || '';
            this.streetname = c?.streetname || '';
            this.building = c?.building || '';
            this.nomineename = c?.nomineename || '';

            // Raw CKYC values
            this.title = c?.title || '';
            this.firstName = c?.firstName || '';
            this.middleName = c?.middleName || '';
            this.lastName = c?.lastName || '';
            this.kycDocNumber = c?.docNumber || '';
            this.ckycDobRaw = c?.dob || '';

            this.isDataFetched = true;

            // Let other components know
            this.api.emitQuote(res);

            // ✅ Only now show the next form
            this.showDetails = true;

            setTimeout(() =>
              document.getElementById('detailsSection')
                ?.scrollIntoView({ behavior: 'smooth' }), 300);

          } else {
            // ❌ Not success → do NOT show next form
            this.errorMsg = res?.errMsg
              ? `${res.errMsg}. Please try again.`
              : 'Verification failed. Please try again.';
            this.clearPrefillFields();
            this.isDataFetched = false;
            this.showDetails = false;
          }
        },
        error: (err) => {
          this.errorMsg = err?.name === 'TimeoutError'
            ? 'Request timed out. Please check your internet connection and try again.'
            : (err?.error?.message || 'Unable to fetch details. Please try again.');
          this.clearPrefillFields();
          this.showDetails = false;
          this.isDataFetched = false;
        },
        complete: () => {
          this.loading = false;
        }
      });
  }

   goTo_Quote(): void {
    const body = {
      UUID: String(this.UUID || ''),
      quote_no: String(this.quote_no || ''),
      user_id: String(this.user_id || ''),
      company_id: String(this.company_id || ''),
      plan_id: String(this.plan_id || ''),
      gender: String(this.gender || ''),
      userPhone: String(this.contact || this.userPhone || ''),
      email: String(this.email || ''),
      state: String(this.state || ''),
      city: String(this.city || ''),
      pincode: String(this.pincode || ''),
      maritalstatus: String(this.maritalstatus || ''),
      streetname: String(this.streetname || ''),
      building: String(this.building || ''),
      nomineename: String(this.nomineename || ''),
      fromDate: this.departureDate ? this.departureDate : '',
      toDate: this.arrivalDate ? this.arrivalDate : '',
      title: String(this.title || ''),
      firstName: String(this.firstName || ''),
      middleName: String(this.middleName || ''),
      lastName: String(this.lastName || ''),
      dob: String(this.ckycDobRaw || ''), // raw CKYC dob "14-APR-1998"
      docNumber: String(this.kycDocNumber || this.docNumber.toUpperCase() || '')
    };

    this.loading = true;
    this.errorMsg = '';

    this.api.sendProposal(body).subscribe({
      next: (res: any) => {
        // Broadcast the response if needed elsewhere
        this.api.emitQuote({ source: 'proposal', response: res });

        // ---- ✅ SECOND API ERROR HANDLING LOGIC ----
        const perr = res?.proposalResponse.pError_out;
        const errNumber = perr?.errNumber != null ? String(perr.errNumber) : undefined;
        const errTextRaw = perr?.errText ?? null;
        const errText = (errTextRaw === null || errTextRaw === undefined) ? '' : String(errTextRaw).trim();

        const okSecond =
          errNumber === '0' &&
          (errText === '' || errText == null);

        if (okSecond) {
          // Proceed to next page
          this.router.navigate(['/travelquote']).then(() => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          });
        } else {
          // Block and show error
          const msg = errText || 'Unable to proceed. Please try again.';
          window.alert(msg);
          this.errorMsg = msg;
        }
      },
      error: (err) => {
        this.errorMsg = err?.error?.message || 'Failed to submit proposal';
      },
      complete: () => {
        this.loading = false;
      }
    });
  }

  private clearPrefillFields() {
    this.name = '';
    this.city = '';
    this.contact = '';
    this.birthDate = '';
    this.departureDate = '';
    this.arrivalDate = '';
    this.pincode = '';
    Object.keys(this.lock).forEach(k => this.lock[k] = false);

    this.UUID = '';
    this.quote_no = '';
    this.user_id = '';
    this.company_id = '';
    this.plan_id = '';
    this.gender = '';
    this.email = '';
    this.state = '';
    this.maritalstatus = '';
    this.streetname = '';
    this.building = '';
    this.nomineename = '';

    this.title = '';
    this.firstName = '';
    this.middleName = '';
    this.lastName = '';
    this.kycDocNumber = '';
    this.ckycDobRaw = '';
  }
}
