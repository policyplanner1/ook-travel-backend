import { Component } from '@angular/core';

interface SubProduct {
  name: string;
  url: string;
}

interface Product {
  name: string;
  expanded: boolean;
  subProducts: SubProduct[];
}

@Component({
  selector: 'app-footer',
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.css']
})
export class FooterComponent {
  isPopupOpen = false;

  togglePopup() {
    this.isPopupOpen = !this.isPopupOpen;
  }
  products: Product[] = [
    {
      name: 'SME Insurance',
      expanded: false,
      subProducts: [
        { name: 'Group Health Insurance', url: '#' },
        { name: 'Cyber Insurance', url: '#' },
        { name: 'D&O Insurance', url: '#' },
        { name: 'Worker Compensation', url: '#' }
      ]
    },
    {
      name: 'Motor Insurance',
      expanded: false,
      subProducts: [
        // { name: 'Car Insurance', url: 'https://www.policyplanner.com/Motor_Insurance/car-insurance.php' },
        { name: 'Car Insurance', url: 'https://policyplanner.com/HEPH/v2/login.php?insurance=car' },
        // { name: 'Bike Insurance', url: 'https://www.policyplanner.com/Motor_Insurance/bike-insurance.php' }
        { name: 'Bike Insurance', url: 'https://policyplanner.com/HEPH/v2/login.php?insurance=bike' }
      ]
    },
    {
      name: 'Health Insurance',
      expanded: false,
      subProducts: [
        { name: 'Family Health Insurance', url: 'https://policyplanner.com/health-insurance.php' },
        { name: 'Parents Health Insurance', url: 'https://policyplanner.com/health-insurance.php' },
        { name: 'Individual Health Insurance', url: 'https://policyplanner.com/health-insurance.php' },
        { name: 'Maternity Health Insurance', url: 'https://policyplanner.com/health-insurance.php' },
        { name: 'Senior Citizen Insurance', url: 'https://policyplanner.com/health-insurance.php' }
      ]
    },
    {
      name: 'Term Insurance',
      expanded: false,
      subProducts: [
        { name: 'LIC Term Insurance', url: 'https://policyplanner.com/enquiry/term-insurance.php' },
        { name: 'Term Insurance vs ULIP', url: 'https://policyplanner.com/enquiry/term-insurance.php' },
        { name: 'Increasing Term Insurance', url: 'https://policyplanner.com/enquiry/term-insurance.php' },
        { name: 'Types of Death Covered', url: 'https://policyplanner.com/enquiry/term-insurance.php' },
        { name: 'Policy Period', url: 'https://policyplanner.com/enquiry/term-insurance.php' }
      ]
    },
    {
      name: 'Saving Plan',
      expanded: false,
      subProducts: [
        { name: 'Guaranteed Plans with immediate Returns', url: 'https://policyplanner.com/enquiry/saving-plan.php' },
        { name: 'Guaranteed Plans defer Returns', url: 'https://policyplanner.com/enquiry/saving-plan.php' },
        { name: 'Unit-linked investment plans', url: 'https://policyplanner.com/enquiry/saving-plan.php' },
        { name: 'Pension Plan with an immediate annuity', url: 'https://policyplanner.com/enquiry/saving-plan.php' },
        { name: 'Pension Plan with defer annuity', url: 'https://policyplanner.com/enquiry/saving-plan.php' },
        { name: 'Child Saving Plan', url: 'https://policyplanner.com/enquiry/saving-plan.php' },
        { name: 'Retirement Plan', url: 'https://policyplanner.com/enquiry/saving-plan.php' },
        { name: 'Tax Saving Investment', url: 'https://policyplanner.com/enquiry/saving-plan.php' },
        { name: 'Smart Deposit', url: 'https://policyplanner.com/enquiry/saving-plan.php' }
      ]
    },
    {
      name: 'Travel Insurance',
      expanded: false,
      subProducts: [
        { name: 'Get Travel Insurance', url: 'https://policyplanner.com/enquiry/form.php' },
        { name: 'Claim Travel Insurance', url: 'https://policyplanner.com/enquiry/form.php' },
        { name: 'Travel Insurance for Asia', url: 'https://policyplanner.com/enquiry/form.php' },
        { name: 'Travel Insurance Calculator', url: 'https://policyplanner.com/enquiry/form.php' },
        { name: 'Multiple Travel Insurance', url: 'https://policyplanner.com/enquiry/form.php' }
      ]
    }
  ];

  toggleSubItems(product: Product): void {
    product.expanded = !product.expanded;
  }
}

