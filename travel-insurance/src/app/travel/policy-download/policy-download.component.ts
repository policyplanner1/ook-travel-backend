import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { finalize } from 'rxjs/operators';
import { HttpErrorResponse, HttpResponse } from '@angular/common/http';
import { TravelServiceService } from 'src/app/services/travel-service.service';

@Component({
  selector: 'app-policy-download',
  templateUrl: './policy-download.component.html',
  styleUrls: ['./policy-download.component.css']
})
export class PolicyDownloadComponent implements OnInit, OnDestroy {
  uuid = '';
  waShareUrl = '';

  loading = false;
  downloading = false;
  errorMsg = '';
  apiRes: any;
  pdfObjectUrl: string | null = null;
  policyNo = '';

  toast = { show: false, msg: '' as string };
  private toastTimer?: any;
  private subs = new Subscription();

  private readonly USE_TEST_RESPONSE = false; // <- ensure real APIs run

  constructor(
    private route: ActivatedRoute,
    private policyApi: TravelServiceService
  ) {}

  ngOnInit(): void {
    // Get UUID from route or query
    this.uuid =
      this.route.snapshot.paramMap.get('uuid') ||
      this.route.snapshot.queryParamMap.get('uuid') ||
      '';

    if (this.USE_TEST_RESPONSE) {
      const test = {
        ok: true,
        cached: false,
        uuid: '678e718c-20b3-4370-8a03-c47ce4b0fd4d',
        policyNo: '12-9910-0007815017-00',
        amt: '95.00',
        name: 'Ketan Ramesh Yeole',
        email: 'ketanyeole9@gmail.com',
        mobile: '9503316064',
        fromDate: '01-SEP-2025',
        toDate: '01-SEP-2025'
      };

      if (!this.uuid) this.uuid = test.uuid;

      this.apiRes = {
        ok: test.ok,
        cached: test.cached,
        uuid: test.uuid,
        policyNo: test.policyNo,
        premiumInclGst: test.amt,
        insuredName: test.name,
        email: test.email,
        mobile: test.mobile,
        fromDate: test.fromDate,
        toDate: test.toDate,
        status: 'Active'
      };
      this.policyNo = test.policyNo;
      this.waShareUrl = this.buildWaShareUrl();
      this.loading = false;
      return;
    }

    if (!this.uuid) {
      this.errorMsg = 'UUID missing in URL.';
      this.loading = false; // ensure flag is not stuck
      return;
    }

    this.loading = true;
    const sub = this.policyApi.fetchByUUID(this.uuid)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (res: any) => {
          this.apiRes = res;
          this.policyNo = res?.policyNo || '';
          this.waShareUrl = this.buildWaShareUrl();

          const b64 = (res as any)?.pdfBase64 || (res as any)?.base64;
          if (b64 && typeof b64 === 'string') {
            try {
              const blob = this.base64ToBlob(b64, 'application/pdf');
              if (blob.size > 0) {
                this.safeRevokePdfUrl();
                this.pdfObjectUrl = URL.createObjectURL(blob);
              } else {
                this.errorMsg = 'Received an empty PDF file.';
              }
            } catch {
              this.errorMsg = 'Failed to prepare the PDF file.';
            }
          }
        },
        error: (err) => {
          this.errorMsg = this.humanizeHttpError(err);
          this.showToast(this.errorMsg);
        }
      });
    this.subs.add(sub);
  }

  // Util: base64 → Blob
  private base64ToBlob(base64: string, contentType = 'application/octet-stream'): Blob {
    const clean = base64.replace(/^data:.*;base64,/, '');
    const byteChars = atob(clean);
    const byteNumbers = new Array(byteChars.length);
    for (let i = 0; i < byteChars.length; i++) byteNumbers[i] = byteChars.charCodeAt(i);
    const byteArray = new Uint8Array(byteNumbers);
    return new Blob([byteArray], { type: contentType });
  }

  downloadPolicyPdf(): void {
    if (!this.uuid || this.downloading) return;

    this.downloading = true;
    this.errorMsg = '';

    const sub = this.policyApi.downloadPolicyPdf(this.uuid)
      .pipe(finalize(() => (this.downloading = false)))
      .subscribe({
        next: (resp: HttpResponse<Blob>) => {
          const blob = resp.body;
          if (!blob || blob.size === 0) {
            this.errorMsg = 'Empty file received.';
            this.showToast(this.errorMsg);
            return;
          }

          // Optional: sanity check MIME
          const ct = resp.headers.get('content-type') || resp.headers.get('Content-Type');
          if (ct && !ct.toLowerCase().includes('pdf')) {
            // Some backends mislabel; only warn but still allow download
            console.warn('Unexpected content-type:', ct);
          }

          let filename = this.policyNo ? `${this.policyNo}.pdf` : 'policy.pdf';
          const cd = resp.headers.get('content-disposition') || resp.headers.get('Content-Disposition');
          if (cd) {
            const match = /filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i.exec(cd);
            if (match && match[1]) filename = decodeURIComponent(match[1]);
          }

          const url = URL.createObjectURL(blob);
          try {
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            this.showToast('Policy downloaded.');
          } finally {
            URL.revokeObjectURL(url);
          }
        },
        error: (err) => {
          this.errorMsg = this.humanizeHttpError(err);
          this.showToast(this.errorMsg);
        }
      });

    this.subs.add(sub);
  }

  copy(value: string) {
    navigator.clipboard.writeText(value)
      .then(() => this.showToast('Copied to clipboard.'))
      .catch(() => this.showToast('Couldn’t copy (permissions).'));
  }

  private buildWaShareUrl(): string {
    const text = [
      this.policyNo ? `Policy ${this.policyNo}` : '',
      this.apiRes?.insuredName ? `– ${this.apiRes.insuredName}` : '',
      this.uuid ? `UUID: ${this.uuid}` : ''
    ].filter(Boolean).join(' ');
    const encoded = encodeURIComponent(text);
    return `https://wa.me/?text=${encoded}`;
  }

  private humanizeHttpError(err: any): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 0) return 'Network error. Check your internet connection.';
      if (err.status === 404) return 'Record not found for the provided UUID.';
      if (err.status === 422) return 'Invalid request. Please verify the UUID.';
      if (err.status >= 500) return 'Server error. Please try again later.';
      // Prefer backend message if present
      return err.error?.message || err.message || 'Request failed.';
    }
    // Non-HTTP error (thrown locally)
    return err?.message || 'Unexpected error occurred.';
  }

  private safeRevokePdfUrl() {
    if (this.pdfObjectUrl) {
      URL.revokeObjectURL(this.pdfObjectUrl);
      this.pdfObjectUrl = null;
    }
  }

  showToast(msg: string) {
    this.toast.msg = msg;
    this.toast.show = true;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => (this.toast.show = false), 1600);
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
    clearTimeout(this.toastTimer);
    this.safeRevokePdfUrl();
  }
}
