import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { HeaderComponent } from './shared/header/header.component';
import { FooterComponent } from './shared/footer/footer.component';
import { EnterPanNoComponent } from './travel/enter-pan-no/enter-pan-no.component';
import { QuoteComponent } from './travel/quote/quote.component';
import { PolicyDownloadComponent } from './travel/policy-download/policy-download.component';

const routes: Routes = [
  { path: '', component: EnterPanNoComponent }, 
  { path: 'header', component: HeaderComponent },
  { path: 'footer', component: FooterComponent },
  // { path: 'enterPan', component: EnterPanNoComponent },
  { path: 'travelquote', component: QuoteComponent },
   { path: 'policy-download/:uuid', component: PolicyDownloadComponent },
  { path: '**', redirectTo: '' } // fallback to root if unknown route
];



@NgModule({
  imports: [RouterModule.forRoot(routes, { useHash: true })], 
  exports: [RouterModule]
})
export class AppRoutingModule { }
