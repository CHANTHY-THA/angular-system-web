import { Injectable } from '@angular/core';
import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { BillingModuleRequest } from 'src/app/model/billing.model';
import { DecimalPipe } from '@angular/common';
import { Criterial } from 'src/app/services/predata/criterial';
import { PreData } from 'src/app/model/pre.data';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { PredataService } from 'src/app/services/predata/predata.service';
pdfMake.vfs = pdfFonts.pdfMake.vfs;

@Injectable({
  providedIn: 'root',
})

export class BillingPrintPageService {
  // company information
  nameEn = "CKSN INTERNATIONAL TRANSPORT CO., LTD";
  nameKh = "ស៊ីខេអេសអិន អ៊ិនធើណេសិនណល ត្រេនស្ព័ត ឯ.ក";
  vatNo = "L001-901903051";
  addressKh = "អាសយដ្ឋាន៖ #១៦៨ ផ្លូវ១៩៨០ ភូមិភ្នំពេញថ្មី សង្កាត់ភ្នំពេញថ្មី" + "\n" + "ខណ្ឌសែនសុខ រាជធានីភ្នំពេញ កម្ពុជា";
  addressEn = "Address: Building#168, Lot 561 St.1980, Sangkat Phnom Penh Thmey," + '\n' + "Khan Sensok, Phnom Penh City, Kingdom of Cambodia";

  // customer name
  fuchs_cambodia = "FUCHS (CAMBODIA) CO., LTD";
  customer_maersk = "MAERSK LOGISTICS & SERVICES (CAMBODIA) CO., LTD";
  module = "Billing";

  billingStatusApproveID = Criterial.billing_status_approved;
  billingStatusCompleteID = Criterial.billing_status_completed;
  baseUrl = window.location.origin;
  completedDownloads: number = 0;
  logo = "logo";
  checkMode: boolean = false;
  airExportModeList: PreData[] = [];
  signatureName = "sovannary_signature1";

  imageVars: any = {
    logo: this.baseUrl + '/assets/img/CKSN.png',
    not_for_declaration: this.baseUrl + '/assets/img/not-for-declaration.png',
    sovannary_signature: this.baseUrl + '/assets/img/signature/sovannary.png',
    sovannary_signature1: this.baseUrl + '/assets/img/signature/sovannary1.png',
    sundy_signature: this.baseUrl + '/assets/img/signature/sundy.png',
    silay_signature: this.baseUrl + '/assets/img/signature/silay.png',
    kounthea_signature: this.baseUrl + '/assets/img/signature/kounthea.png',
    CKSN_stamp: this.baseUrl + '/assets/img/CKSN_stamp.png',
  };

  constructor(
    private readonly datePip: DateFormatPipe,
    private readonly decimalPipe: DecimalPipe,
    private readonly predataService: PredataService,
  ) { }

  isMaersk(billing: BillingModuleRequest): boolean {
    return billing.billingTo?.name === this.customer_maersk;
  }

  //#region Debit note(DE)
  async onPrintBillingDebitnot(billing: BillingModuleRequest, index: number) {
    let title = billing.title == null ? billing.billingType.value : billing.title;
    let baseUrl = window.location.origin;
    //font
    (<any>pdfMake).fonts = {
      khmerFont: {
        normal: baseUrl + '/assets/fonts/Hanuman-Regular.ttf',
        bold: baseUrl + '/assets/fonts/Hanuman-Bold.ttf',
      },
      khmerOSMuol: {
        normal: baseUrl + '/assets/fonts/KhmerOSmuol.ttf',
        bold: baseUrl + '/assets/fonts/KhmerOSmuol.ttf',
      },
      khmerMuol: {
        normal: baseUrl + '/assets/fonts/KhmerMuol.ttf',
        bold: baseUrl + '/assets/fonts/KhmerMuol.ttf',
      },
      khmerOSbattambang: {
        normal: baseUrl + '/assets/fonts/KhmerOSBattambang-Regular.ttf',
        bold: baseUrl + '/assets/fonts/KhmerOSBattambang-Bold.ttf',
      },
      Quicksand: {
        normal: baseUrl + '/assets/fonts/Quicksand-Regular.ttf',
        bold: baseUrl + '/assets/fonts/Quicksand-Bold.ttf',
      },
      Noto: {
        normal: baseUrl + '/assets/fonts/NotoSansSC-Regular.otf',
      },
      Roboto: {
        normal: baseUrl + '/assets/fonts/Roboto-Regular.ttf',
        bold: baseUrl + '/assets/fonts/Roboto-Bold.ttf',
        italics: baseUrl + '/assets/fonts/Roboto-Italic.ttf',
      },
    };

    let blank = "N/A"
    let containerList = billing.booking.container;
    let container = "";
    let quantityTotal = 0;
    let gwTotal = 0;
    let cbmTotal = 0;
    let qtyType = "";
    let gwType = "";
    let cbmType = "";

    let qty = "";
    let deliveryDate = "";
    let totalAmount = 0;
    // customer font size
    let item_length = billing.rateService?.length ?? 0;
    let font_item = item_length > 10 ? 6 : 8;
    let font_header = item_length > 10 ? 7 : 9;
    let font_sub_header = item_length > 10 ? 6 : 7;
    let margin_signature = item_length > 10 ? [0, 0, 18, 0] : [0, 0, 8, 0];

    if (billing.booking.container.length > 0) {
      billing.booking.container[0].multiDelivery.forEach(del => {
        deliveryDate += this.datePip.formatdate(del.deliveryDate, "dd-MMM-yyy") + "/ ";
      })
    }

    containerList.forEach(con => {
      quantityTotal += con.quantity;
      gwTotal += con.gw;
      cbmTotal += con.cbm;

      let conList = containerList.filter(cl => (cl.containerSize.toLowerCase() == con.containerSize.toLowerCase()) && con.isActive == 1);
      if (conList.length > 1) {
        for (let i = 1; i < conList.length; i++) {
          conList[i].isActive = 0;
        }
      }

      if (conList.length >= 1) {
        container += con.containerSize + "*" + conList.length + "/ ";
      }

    });

    //get first container info
    if (containerList.length > 0) {
      qtyType = containerList[0].quantityUnitType ? containerList[0].quantityUnitType.value : blank
      gwType = containerList[0].gwUnitType ? containerList[0].gwUnitType.value : blank
      cbmType = containerList[0].cbmUnitType ? containerList[0].cbmUnitType.value : blank
    }

    // container information
    let containerSize = container != "" ? container.slice(0, -2) : blank;
    let containerNo = billing.container ? billing.container : blank;
    let loadingDate = deliveryDate != "" ? deliveryDate.slice(0, -2) : blank;
    // split container from text to array
    let containerNoArray = containerNo !== blank ? containerNo.split("/ ") : [];
    let chunkSize = Math.ceil(containerNoArray.length / 3);
    let firstArray = containerNoArray.slice(0, chunkSize);
    let secondArray = containerNoArray.slice(chunkSize, chunkSize * 2);
    let thirdArray = containerNoArray.slice(chunkSize * 2);
    let containerNo1 = "";
    let containerNo2 = "";
    let containerNo3 = "";
    firstArray.forEach(con => { containerNo1 += con + "\n" });
    secondArray.forEach(con => { containerNo2 += con + "\n" });
    thirdArray.forEach(con => { containerNo3 += con + "\n" });
    // customer information
    let customerNameEn = billing.customerID ? billing.billingTo.name.toUpperCase() : billing.customerName ? billing.customerName.toUpperCase() : blank;
    let address = billing.customerID ? billing.billingTo.address1 ? billing.billingTo.address1 : blank : blank;
    let attentionCustomer = billing.customerID ? billing.billingTo.contactName ? billing.billingTo.contactName : blank : blank;
    let telephoneCustomer = billing.customerID ? billing.billingTo.telephone1 ? billing.billingTo.telephone1 : blank : blank;
    let emailCustomer = billing.customerID ? billing.billingTo.email1 ? billing.billingTo.email1 : blank : blank;
    let vatNoCustomer = billing.customerID ? billing.billingTo.VATNo ? billing.billingTo.VATNo : blank : blank;

    let attention = billing.attention ? billing.attention : attentionCustomer;
    let telephone = billing.telephone ? billing.telephone : telephoneCustomer;
    let email = billing.email ? billing.email : emailCustomer;
    // let checkCustomer = customerNameEn.trim() == this.tan_cang ? true : false;
    let mandatoryData = billing.billingTo?.mandatoryData?.filter(el => el.module.toLowerCase().includes("billing") && el.isActive == true) ?? [];
    let isDSService = mandatoryData.filter(el => el.name.toLowerCase().includes("dsservice") && el.requiredItem == true);
    if (isDSService.length > 0) {
      title = title + ` (${isDSService[0].description})`;
    }

    // booking information
    let commodity = billing.booking.commodity != null ? billing.booking.commodity : blank;
    let mbl = billing.booking.mbl != null ? billing.booking.mbl : blank;
    let bookingNumber = billing.booking.bookingNumber != null ? billing.booking.bookingNumber : blank;
    let etdPOL = billing.booking.etdPOL ? this.datePip.formatdate(billing.booking.etdPOL, "dd-MMM-yy") : blank;
    let etaPOD = billing.booking.etaPOD ? this.datePip.formatdate(billing.booking.etaPOD, "dd-MMM-yy") : blank;
    let shipper = billing.booking.shipperExporterSeller ? billing.booking.shipperExporterSeller.name : blank;
    let consignee = billing.booking.consignee ? billing.booking.consignee.name : blank;
    let type = billing.booking.mode != null ? billing.booking.mode.value : blank;
    let billing_date = billing.billing_date != null ? this.datePip.formatdate(billing.billing_date, "dd-MMM-yy") : blank;
    let due_date = billing.due_date != null ? this.datePip.formatdate(billing.due_date, "dd-MMM-yy") : blank;
    let mode = billing.booking.mode != null ? billing.booking.mode.typeCode : "";
    let term = billing.booking.incoterm != null ? billing.booking.incoterm.value : blank;
    let pol = billing.booking.pol ? billing.booking.pol.port.toUpperCase() : blank;
    let pod = billing.booking.pod ? billing.booking.pod.port.toUpperCase() : blank;
    let border = billing.booking.border ? billing.booking.border.value.toUpperCase() : blank;
    let delivery_place = billing.booking.finalDestination ? billing.booking.finalDestination : blank;
    let cbm = mode == 1 ? "/ " + cbmTotal.toLocaleString('en-US') + " " + cbmType : "";
    qty = quantityTotal.toLocaleString('en-US') + " " + qtyType + "/ " + gwTotal.toLocaleString('en-US') + " " + gwType + cbm;

    // billing information
    let revision = billing.numOfReject > 0 ? billing.numOfReject : 0;
    let invoiceNumber = billing.invoiceNumber ? billing.invoiceNumber : blank;
    // let user = billing.operation.firstName.toUpperCase();  
    let userName = billing.operation.lastName.toUpperCase() + " " + billing.operation.firstName[0].toUpperCase() + billing.operation.firstName.substring(1).toLowerCase();
    let approveBy = billing.approveby ? billing.approveby.lastName.toUpperCase() + " " + billing.approveby.firstName[0].toUpperCase() + billing.approveby.firstName.substring(1).toLowerCase() : blank;
    // add mbl in file name
    let booking_number = billing.booking.bookingNumber ? billing.booking.bookingNumber : mbl;
    let mblNo = mode == 2 ? " - " + booking_number : "";
    let fileName = invoiceNumber + " - " + customerNameEn + mblNo + " - " + billing.CKSNFile + " - " + userName;
    let fileName_completed = invoiceNumber + " - " + billing.CKSNFile + " - " + billing_date + " - " + userName + " - " + approveBy + " - " + customerNameEn;
    let signatureName = billing.approveby ? billing.approveby.signatureName : "";

    // remark information
    let remark = billing.exchangeRate_remark ? billing.exchangeRate_remark.toLocaleString('en-US') : "0.00";
    let total_remark = billing.total_remark ? billing.total_remark.toLocaleString('en-US') : "0.00";
    let balance_remark = billing.balance_remark ? billing.balance_remark.toLocaleString('en-US') : "0.00";
    let tax_paid_remark = billing.tax_paid_remark ? billing.tax_paid_remark.toLocaleString('en-US') : "0.00";
    let tax_due_balance_KHR = Number(Number(billing.total_remark) - (Number(billing.balance_remark) + Number(billing.tax_paid_remark)));
    let tax_due_balance_USD = billing.exchangeRate_remark ? (Number(tax_due_balance_KHR) / billing.exchangeRate_remark).toFixed(2) : "0.00";

    //logo
    let logo = billing.isLogo == true ? {
      image: this.logo,
      width: 90,
    } : {};

    let heading = billing.isHeader == true ? {
      stack: [
        // {
        //   text: this.nameKh,
        //   fontSize: 7,
        //   bold: true,
        //   font: 'khmerOSMuol',
        // },
        // { text: '\n' },
        {
          text: this.nameEn,
          fontSize: 8,
          margin: [0, 10, 0, 2],
          bold: true,
        },
        {
          text: this.addressEn,
          fontSize: 7,
          margin: [0, 1],
        },
      ],
      margin: [0, 0, 90, 0], // [left, top, right, bottom]
      alignment: "center",
    } : {};

    let jobNumber = billing.jobNumber ?
      {
        text: [
          { text: "Job Number : " },
          { text: billing.jobNumber, fontSize: 7, bold: true }
        ]
      } : {};

    let incNumber = billing.incNumber ?
      {
        text: [
          { text: "Invoice Number : " },
          { text: billing.incNumber, fontSize: 7, bold: true }
        ]
      } : {};

    // main content
    let content: any = [];
    let footer: any = [];

    //content header
    let invoiceHeader: any = [
      //logo
      {
        columns: [
          logo,
          heading
        ],
        alignment: 'justify',
        margin: [0, -10, 0, 0],
      },

      //title
      {
        text: title,
        fontSize: 10,
        bold: true,
        alignment: "center",
        margin: [0, 12, 0, 10],
      },

      {
        columns: [
          {
            stack: [
              revision > 0 ? {
                text: [
                  { text: "Revision : " },
                  { text: revision }
                ],
                margin: [0, 2]
              } : {},
              {
                text: [
                  { text: "លេខវិក្កយបត្រ ", font: 'khmerFont' },
                  { text: billing.isInvoiceBilling ? "(Invoice No) : " : "(Debit No) : " },
                  { text: invoiceNumber, bold: true }
                ],
                margin: [0, 2]
              },
              {
                text: [
                  { text: "កាលបរិច្ឆេទ ", font: 'khmerFont' },
                  { text: "(Date) : " },
                  { text: billing_date }
                ],
                margin: [0, 2]
              },
              {
                text: [
                  { text: "ថ្ងៃផុតកំណត់បង់ប្រាក់ ", font: 'khmerFont' },
                  { text: "(Due Date) : " },
                  { text: due_date }
                ],
                margin: [0, 2]
              },
              {
                text: [
                  jobNumber,
                ],
                margin: [0, 2],
              },
              {
                text: [
                  incNumber
                ],
                margin: [0, 2],
              }
            ],
            fontSize: font_item,
            alignment: 'right',
          },
        ]
      },
    ];

    //Table items
    let tableItemCustomers;
    let tableItems;

    //customer content
    let tableCustomerHeader = [
      {
        text: [
          { text: "អតិថិជន ", font: 'khmerFont' },
          { text: "/ ", },
          { text: "Customer(Bill To): ", },
        ],
        margin: [0, 1],
        fontSize: font_item,
        bold: true,
        fillColor: '#cccccc',
      },
      {
        text: [
          { text: "លេខយោង ", font: 'khmerFont' },
          { text: "(Shippment Information): ", },
        ],
        margin: [0, 1],
        fontSize: font_item,
        bold: true,
        fillColor: '#cccccc',
      }
    ];

    // booking table information
    let tableContentCustomer: any = [];
    tableContentCustomer.push(tableCustomerHeader);
    let itemCustomer: any = [
      [
        {
          stack: [
            {
              columns: [
                { text: "Client: ", width: 50 },
                { text: customerNameEn },
              ],
              margin: [0, 2]
            },
            {
              columns: [
                { text: "Address: ", width: 50 },
                { text: address },
              ],
              margin: [0, 2]
            },
            {
              columns: [
                { text: "Attn: ", width: 50 },
                { text: attention },
              ],
              margin: [0, 2]
            },
            {
              columns: [
                { text: "H/P: ", width: 50 },
                { text: telephone },
              ],
              margin: [0, 2]
            },
            {
              columns: [
                { text: "Email: ", width: 50 },
                { text: email },
              ],
              margin: [0, 2]
            },
            {
              columns: [
                { text: "Tax: ", width: 50 },
                { text: vatNoCustomer },
              ],
              margin: [0, 2]
            },
          ],
          fontSize: font_item,
        },
        {
          stack: [
            {
              columns: [
                { text: "Commodity: ", width: 60 },
                { text: commodity, font: 'khmerFont' },
              ],
              margin: [0, 2]
            },
            {
              columns: [
                { text: "Container Size: ", width: 60 },
                { text: containerSize },
              ],
              margin: [0, 2]
            },
            {
              columns: [
                { text: "QTY: ", width: 60 },
                { text: qty },
              ],
              margin: [0, 2]
            },
            {
              columns: [
                { text: mode == 1 ? "MBL: " : "Booking No: ", width: 60 },
                { text: mode == 1 ? mbl : bookingNumber },
              ],
              margin: [0, 2]
            },
            {
              columns: [
                { text: "Container No: ", width: 60 },
                containerNoArray.length <= 25 ? {
                  columns: [
                    { text: containerNo1, with: '34%', lineHeight: 1.4 },
                    { text: containerNo2, with: '33%', lineHeight: 1.4 },
                    { text: containerNo3, with: '33%', lineHeight: 1.4 },
                  ],
                } : { text: containerNo }
                // {
                //   columns: [
                //     { text: containerNo1, with: '34%', lineHeight: 1.4, },
                //     { text: containerNo2, with: '33%', lineHeight: 1.4, },
                //     { text: containerNo3, with: '33%', lineHeight: 1.4, },
                //   ]
                // }
              ],
              margin: [0, 1]
            },

            mode != 1 ? {
              columns: [
                { text: "Loading Date: ", width: 60 },
                { text: loadingDate }
              ],
              margin: [0, 1]
            } : {},

            {
              columns: [
                {
                  stack: [
                    {
                      columns: [
                        { text: "ETD: ", width: 60 },
                        { text: etdPOL }
                      ]
                    }
                  ],
                  margin: [0, 2]
                },
                {
                  stack: [
                    {
                      columns: [
                        { text: "POL: ", width: 50 },
                        { text: pol },
                      ]
                    }
                  ],
                  margin: [0, 2]
                }
              ],
              alignment: 'justify',
            },
            {
              columns: [
                {
                  stack: [
                    {
                      columns: [
                        { text: "ETA: ", width: 60 },
                        { text: etaPOD }
                      ]
                    }
                  ],
                  margin: [0, 2]
                },
                {
                  stack: [
                    {
                      columns: [
                        { text: "POD: ", width: 50 },
                        { text: pod },
                      ]
                    }
                  ],
                  margin: [0, 2]
                }
              ],
              // columnGap: 15,
              alignment: 'justify',
            },

            // {
            //   columns: [
            //     { text: "ETA: ", width: 60 },
            //     { text: etaPOD },
            //   ],
            //   margin: [0, 2]
            // },
            // {
            //   columns: [
            //     { text: "POD: ", width: 60 },
            //     { text: pod },
            //   ],
            //   margin: [0, 2]
            // },

            {
              columns: [
                { text: "BORDER: ", width: 60 },
                { text: border },
              ],
              margin: [0, 2]
            },
            {
              columns: [
                { text: "File No: ", width: 60 },
                { text: billing.CKSNFile },
              ],
              margin: [0, 2]
            },

            // mode != 1 ? {
            //   columns: [
            //     { text: "Term: ", width: 60 },
            //     { text: term }
            //   ],
            //   margin: [0, 2]
            // } : {},

            mode == 1 ? billing.isConsignee ? {
              columns: [
                { text: "Cnee: ", width: 60 },
                { text: consignee },
              ],
              margin: [0, 2]

            } : {}
              : {
                columns: [
                  { text: "Shipper: ", width: 60 },
                  { text: shipper },
                ],
                margin: [0, 2]
              },

            // {
            //   columns: [
            //     { text: "Type: ", width: 60 },
            //     { text: type },
            //   ],
            //   margin: [0, 2]
            // },

            {
              columns: [
                {
                  stack: [
                    {
                      columns: [
                        { text: "Type: ", width: 60 },
                        { text: type }
                      ]
                    }
                  ],
                  margin: [0, 2]
                },
                mode == 1 ? {
                  stack: [
                    {
                      columns: [
                        { text: "Term: ", width: 50 },
                        { text: term },
                      ]
                    }
                  ],
                  margin: [0, 2]
                } : {}
              ],
              alignment: 'justify',
            },
            billing.isDeliveryPlace ? {
              columns: [
                { text: "Delivery place: ", width: 60 },
                { text: delivery_place },
              ],
              margin: [0, 2]
            } : {},
          ],
          fontSize: font_item,
        }
      ],
    ];

    if (itemCustomer.length) {
      content = [];
      tableContentCustomer.push(...itemCustomer);
    }

    tableItemCustomers = [
      {
        style: { fontSize: 9 },
        table: {
          headerRows: 1,
          widths: [270, 270],
          body: tableContentCustomer,
        },
        layout: {
          hLineWidth: function () {
            return 0.1;
          },
          vLineWidth: function () {
            return 0.1;
          }
        }
      },
    ];

    //content header
    let tableHeader = [
      {
        text: [
          { text: "លរ" + '\n', font: 'khmerFont', fontSize: font_header, },
          { text: "NO", fontSize: font_sub_header, },
        ],
        alignment: 'center',
        margin: [0, 2],
        bold: true,
        fillColor: '#cccccc',
      },
      {
        text: [
          { text: "បរិយាយមុខទំនិញ" + '\n', font: 'khmerFont', fontSize: font_header, },
          { text: "DESCRIPTION", fontSize: font_sub_header, },
        ],
        alignment: 'center',
        margin: [0, 2],
        bold: true,
        fillColor: '#cccccc',
      },
      {
        text: [
          { text: "បរិមាណ" + '\n', font: 'khmerFont', fontSize: font_header, },
          { text: "QTY", fontSize: font_sub_header, },
        ],
        alignment: 'center',
        margin: [0, 2],
        bold: true,
        fillColor: '#cccccc',
      },
      {
        text: [
          { text: "ថៃ្លមួយឯកតា" + '\n', font: 'khmerFont', fontSize: font_header, },
          { text: "UNIT PRICE", fontSize: font_sub_header, },
        ],
        alignment: 'center',
        margin: [0, 2],
        bold: true,
        fillColor: '#cccccc',
      },
      {
        text: [
          { text: "សរុប" + '\n', font: 'khmerFont', fontSize: font_header, },
          { text: "TOTAL", fontSize: font_sub_header, },
        ],
        alignment: 'center',
        margin: [0, 2],
        bold: true,
        fillColor: '#cccccc',
      },
    ];

    // remark amount
    let remarkAmount = [
      [
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
      ],
      [
        { text: "" },
        {
          text: "Remark:",
          bold: true,
          fontSize: 6,
          margin: [0, 1],
          decoration: 'underline',
        },
        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          text: "Exchange rate 1USD = " + remark + " Riel " + billing.remarkType,
          fontSize: 6,
          margin: [0, 1],
          italics: true,
        },
        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Total Import Custom Duty & Tax:",
              alignment: 'right',
              fontSize: 6,
              margin: [0, 1],
              width: 150,
            },
            {
              text: "KHR " + total_remark,
              alignment: 'right',
              fontSize: 6,
              margin: [0, 1],
              width: 92,
            },
          ],
          alignment: 'justify',
        },
        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Balance with customs' account (if any):",
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 150,
            },
            {
              text: "KHR " + balance_remark,
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 92,
            },
          ],
          alignment: 'justify',
        },

        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Custom duty & tax paid by Customer:",
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 150,
            },
            {
              text: "KHR " + tax_paid_remark,
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 92,
            },
          ],
          alignment: 'justify',
        },

        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Tax Due Balance in KHR:",
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 150,
            },
            {
              text: [
                { text: "KHR " },
                { text: tax_due_balance_KHR ? tax_due_balance_KHR.toLocaleString('en-US') : "0.00" }
              ],
              alignment: 'right',
              bold: true,
              margin: [0, 1],
              fontSize: 6,
              width: 92,
            },
          ],
          alignment: 'justify',
        },

        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Tax Due Balance in USD:",
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 150,
            },
            {
              text: "$ " + tax_due_balance_USD,
              alignment: 'right',
              bold: true,
              margin: [0, 1],
              fontSize: 6,
              width: 92,
            },
          ],
          alignment: 'justify',
        },

        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
      ],

    ];

    //Table content
    let tableContent: any = [];
    tableContent.push(tableHeader);
    let items: any = [];

    //Loop to display billing item
    billing.rateService.forEach((value: any, index: any) => {
      let description = value.Description ? " (" + value.Description + ")" : "";
      //Calculate price
      let unitPrice = value.Cost ? this.decimalPipe.transform(value.Cost, '1.2-3') : '0.00';
      let totalPrice: any = value.Cost * value.quantity;
      totalAmount = totalAmount + (Number(value.Cost) * Number(value.quantity));

      items.push([
        {
          text: index + 1,
          margin: [0, 2],
          alignment: 'center',
          fontSize: font_item,
        },
        {
          text: value.ratesBilling.En_name + description,
          margin: [0, 2],
          fontSize: font_item,
        },
        {
          text: value.quantity.toLocaleString('en-US'),
          margin: [0, 2],
          alignment: 'center',
          fontSize: font_item,
        },
        {
          columns: [
            {
              text: "$",
              alignment: 'left',
              margin: [0, 2],
              fontSize: font_item,
            },
            {
              text: unitPrice,
              margin: [0, 2],
              alignment: 'right',
              fontSize: font_item,
            },
          ],
          alignment: 'justify',
        },

        {
          columns: [
            {
              text: "$",
              alignment: 'left',
              margin: [0, 2],
              fontSize: font_item,
            },
            {
              text: totalPrice ? this.decimalPipe.transform(totalPrice, '1.2-2') : '0.00',
              margin: [0, 2],
              alignment: 'right',
              fontSize: font_item,
            },
          ],
          alignment: 'justify',
        },
      ])
    });

    //footer
    let itemfooter: any = [
      [
        {
          text: userName,
          alignment: 'left',
          border: [false, false, false, false],
          fontSize: font_item,
          colSpan: 2,
          margin: [-5, 2],
        },
        { text: "", border: [true, true, false, false] },
        { text: "", border: [true, true, false, false] },
        {
          text: "Grand Total:",
          margin: [0, 2],
          alignment: 'right',
          fontSize: font_item,
          border: [false, true, true, true],
          bold: true,
        },
        {
          columns: [
            {
              text: "$",
              alignment: 'left',
              margin: [0, 2],
              fontSize: font_item,
            },
            {
              text: totalAmount ? this.decimalPipe.transform(totalAmount, '1.2-2') : '0.00',
              margin: [0, 2],
              alignment: "right",
              fontSize: font_item,
            },
          ],
          alignment: 'justify',
          bold: true,
        },

      ],
      [
        { text: "", border: [false, false, false, false] },
        { text: "", border: [false, false, false, false] },
        { text: "", border: [true, true, false, false] },
        {
          text: "Deposit:",
          margin: [0, 2],
          alignment: 'right',
          fontSize: font_item,
          border: [false, true, true, true],
          bold: true,
        },
        {
          columns: [
            {
              text: "$",
              alignment: 'left',
              margin: [0, 2],
              fontSize: font_item,
            },
            {
              text: billing.deposit ? this.decimalPipe.transform(billing.deposit, '1.2-2') : '0.00',
              margin: [0, 2],
              alignment: "right",
              fontSize: font_item,
            },
          ],
          alignment: 'justify',
          bold: true,
        },

      ],
      [
        { text: "", border: [false, false, false, false] },
        { text: "", border: [false, false, false, false] },
        { text: "", border: [true, true, false, true] },
        {
          text: "Balance Due:",
          margin: [0, 2],
          alignment: 'right',
          fontSize: font_item,
          border: [false, true, true, true],
          bold: true,
        },
        {
          columns: [
            {
              text: "$",
              alignment: 'left',
              margin: [0, 2],
              fontSize: font_item,
            },
            {
              text: totalAmount - billing.deposit ? this.decimalPipe.transform((totalAmount - billing.deposit), '1.2-2') : '0.00',
              margin: [0, 2],
              alignment: "right",
              fontSize: font_item,
            },
          ],
          alignment: 'justify',
          bold: true,
        },

      ],
    ]

    if (items.length) {
      content = [];
      tableContent.push(...items);

      if (billing.isRemark) {
        tableContent.push(...remarkAmount);
      }
    }

    if (itemfooter.length) {
      content = [];
      tableContent.push(...itemfooter)
    }

    tableItems = [
      {
        style: { fontSize: 9 },
        table: {
          headerRows: 1,
          widths: [20, 242, 50, 100, 104],
          body: tableContent,
        },
        layout: {
          hLineWidth: function () {
            return 0.1;
          },
          vLineWidth: function () {
            return 0.1;
          }
        }
      },
    ];

    //content footer
    let billNote: any = [
      {
        stack: [
          billing.isNotDeclaration ? {
            image: "not_for_declaration",
            width: 200,
            margin: [50, -50, 0, 0],
          } : {},
          {
            text: "*Notes:" + '\n',
            fontSize: font_item,
            bold: true,
            margin: [0, 2],
          },
          {
            text: "(1) If any disagreement is not addressed within 7 days of the receipt of this document, it will be considered as accepted.",
            margin: [0, 2],
            fontSize: font_item
          },
        ],
      },
    ];

    //bank info
    let bank_info: any = [
      {
        text: [
          { text: "1. " },
          { text: "ពត៌មានធនាគារសម្រាប់ការទូទាត់ ", font: 'khmerFont' },
          { text: "/ Bank information for payment:" },
        ],
        margin: [0, 2],
        fontSize: 7,
      },
      {
        stack: [
          {
            columns: [
              {
                text: "ឈ្មោះគណនី",
                font: 'khmerFont',
                fontSize: 7,
                width: 60,
              },
              {
                text: "Beneficiary Name:",
                fontSize: 7,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.beneficiary_name : "",
                fontSize: 7,
                // width: 200,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: "លេខគណនី",
                font: 'khmerFont',
                fontSize: 7,
                width: 60,
              },
              {
                text: "Account Number:",
                fontSize: 7,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.acc_number : "",
                fontSize: 7,
                width: 150,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: [
                  {
                    text: "លេខ ",
                    font: 'khmerFont',
                  },
                  {
                    text: "SWIFT"
                  }
                ],
                fontSize: 7,
                width: 60,
              },
              {
                text: "Swift Code:",
                fontSize: 7,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.swift_code : "",
                fontSize: 7,
                width: 150,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: "ឈ្មោះធនាគារ",
                font: 'khmerFont',
                fontSize: 7,
                width: 60,
              },
              {
                text: "Beneficiary Bank Name:",
                fontSize: 7,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.bank_name : "",
                fontSize: 7,
                width: 150,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: "អាស័យដ្ឋានធនាគារ",
                font: 'khmerFont',
                fontSize: 7,
                width: 60,
              },
              {
                text: "Bank Address:",
                fontSize: 7,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.bank_address : "",
                fontSize: 7,
                width: 300,
              }
            ],
            alignment: 'justify',
          },
        ],
        margin: [15, 2],
        bold: true,
      },
      {
        text: "2. All transactions are subject to the Company's Standard Trading Conditions (copy is available upon request)," + '\n' +
          "which in certain circumstances limit or exempt the Company's liability.",
        margin: [0, 2, 0, 10],
        fontSize: 7
      },
    ];

    // signature
    let signature: any = [];

    if ((billing.billingStatusID == this.billingStatusApproveID ||
      billing.billingStatusID == this.billingStatusCompleteID) &&
      signatureName
    ) {
      if (billing.isStamp) {
        signature.push({
          image: "CKSN_stamp",
          width: 100,
          alignment: 'right',
          margin: [0, 0, 0, -50],
        });
      }

      signature.push({
        image: signatureName,
        width: 80,
        alignment: 'right',
        margin: [0, 0, 5, -15],
      })
    }

    signature.push(
      {
        text: "-------------------------------------------" + "\n",
        alignment: 'right',
      },
      {
        text: "AUTHORIZE SIGNATURE",
        fontSize: font_item,
        alignment: 'right',
        margin: margin_signature,
      }
    )

    //footer info
    let billFooter: any = [
      {
        text: [
          { text: "Contact Number: 855-(0)86 4521 68     Email: customercare@cksntransport.com     Website: www.cksntransport.com" + "\n" },
          { text: "Building#168, Lot 561, St.1980, Sangkat Phnom Penh Thmey, Khan Sensok, Phnom Penh City, Kingdom of Cambodia." + "\n" },
          { text: "Your Trusted Transport Partner.", bold: true }
        ],
        fontSize: font_item,
        alignment: 'center',
      },
    ]

    //push element to the contents
    content.push(invoiceHeader);
    content.push([
      {
        text: '  ',
        fontSize: 6,
        margin: [0, 2, 0, 0],
      },
    ]);
    content.push(tableItemCustomers)
    content.push([
      {
        text: '  ',
        fontSize: 6,
        margin: [0, 3, 0, 0],
      },
    ]);
    content.push(tableItems);
    content.push([
      {
        text: '  ',
        fontSize: 6,
        margin: [0, 4, 0, 0],
      },
    ]);
    content.push(billNote);
    content.push([
      {
        text: '  ',
        fontSize: 6,
        margin: [0, 2, 0, 0],
      },
    ]);

    if (billing.isBankAccount) {
      content.push(bank_info)
    }
    content.push([
      (billing.billingStatusID == this.billingStatusApproveID ||
        billing.billingStatusID == this.billingStatusCompleteID) &&
        signatureName
        ? {
          text: '',
          fontSize: 6,
          margin: [0, 2, 0, 0],
        } : {
          text: '  ',
          fontSize: 6,
          margin: [0, 20, 0, 0],
        },
    ]);
    content.push(signature)
    content.push([
      {
        text: '  ',
        fontSize: 6,
        margin: [0, 2, 0, 0],
      },
    ]);

    if (billing.isFooter) {
      footer.push(billFooter)
    }

    var dd = {
      info: {
        title: billing.billingStatusID == this.billingStatusCompleteID ? fileName_completed : fileName,
        // author: 'john doe',
        // subject: 'subject of document',
        // keywords: 'keywords for document',
      },
      pageSize: 'A4',
      pageOrientation: 'portrait',
      pageMargins: [20, 30],
      content: content,
      images: this.imageVars,
      styles: {
        organizationNameKH: {
          fontSize: 16,
          bold: true,
          font: 'khmerFont',
        },
      },

      footer: (currentPage, pageCount) => {
        var textFooter = {
          layout: "noBorders",
          fontSize: 8,
          margin: [95, -20, 5, 0],
          table: {
            body: [footer,
              // [
              //   { text: "Page  " + currentPage.toString() + " of " + pageCount },
              // ],
            ]
          }
        };

        return textFooter;
      },


      defaultStyle: {
        fontSize: 9,
        lineHeight: 1,
        color: '#000',
        font: 'Roboto',
      },
    };

    // download and print page
    if (billing.isDownload) {
      await this.simulatePdfGenerationExpense(dd, index);
      return this.completedDownloads;

    } else {
      pdfMake.createPdf(dd).print();
    }

  }

  //#region Credit Note(CRN)
  async onPrintBillingCreditnote(billing: BillingModuleRequest, index: number) {
    let title = billing.billingType.value;
    let baseUrl = window.location.origin;
    //font
    (<any>pdfMake).fonts = {
      khmerFont: {
        normal: baseUrl + '/assets/fonts/Hanuman-Regular.ttf',
        bold: baseUrl + '/assets/fonts/Hanuman-Bold.ttf',
      },
      khmerOSMuol: {
        normal: baseUrl + '/assets/fonts/KhmerOSmuol.ttf',
        bold: baseUrl + '/assets/fonts/KhmerOSmuol.ttf',
      },
      khmerMuol: {
        normal: baseUrl + '/assets/fonts/KhmerMuol.ttf',
        bold: baseUrl + '/assets/fonts/KhmerMuol.ttf',
      },
      khmerOSbattambang: {
        normal: baseUrl + '/assets/fonts/KhmerOSBattambang-Regular.ttf',
        bold: baseUrl + '/assets/fonts/KhmerOSBattambang-Bold.ttf',
      },
      Quicksand: {
        normal: baseUrl + '/assets/fonts/Quicksand-Regular.ttf',
        bold: baseUrl + '/assets/fonts/Quicksand-Bold.ttf',
      },
      Noto: {
        normal: baseUrl + '/assets/fonts/NotoSansSC-Regular.otf',
      },
      Roboto: {
        normal: baseUrl + '/assets/fonts/Roboto-Regular.ttf',
        bold: baseUrl + '/assets/fonts/Roboto-Bold.ttf',
        italics: baseUrl + '/assets/fonts/Roboto-Italic.ttf',
      },
    };

    let blank = "N/A"
    let containerList = billing.booking.container;
    let container = "";
    let quantityTotal = 0;
    let gwTotal = 0;
    let cbmTotal = 0;
    let qtyType = "";
    let gwType = "";
    let cbmType = "";

    let qty = "";
    let deliveryDate = "";
    let totalAmount = 0;

    if (billing.booking.container.length > 0) {
      billing.booking.container[0].multiDelivery.forEach(del => {
        deliveryDate += this.datePip.formatdate(del.deliveryDate, "dd-MMM-yyy") + "/ ";
      })
    }

    containerList.forEach(con => {
      quantityTotal += con.quantity;
      gwTotal += con.gw;
      cbmTotal += con.cbm;

      let conList = containerList.filter(cl => (cl.containerSize.toLowerCase() == con.containerSize.toLowerCase()) && con.isActive == 1);
      if (conList.length > 1) {
        for (let i = 1; i < conList.length; i++) {
          conList[i].isActive = 0;
        }
      }

      if (conList.length >= 1) {
        container += con.containerSize + "*" + conList.length + "/ ";
      }

    });

    //get first container info
    if (containerList.length > 0) {
      qtyType = containerList[0].quantityUnitType ? containerList[0].quantityUnitType.value : blank
      gwType = containerList[0].gwUnitType ? containerList[0].gwUnitType.value : blank
      cbmType = containerList[0].cbmUnitType ? containerList[0].cbmUnitType.value : blank
    }
    // container information
    let containerSize = container != "" ? container.slice(0, -2) : blank;
    let containerNo = billing.container ? billing.container : blank;
    let loadingDate = deliveryDate != "" ? deliveryDate.slice(0, -2) : blank;
    // split container from text to array
    let containerNoArray = containerNo !== blank ? containerNo.split("/ ") : [];
    let chunkSize = Math.ceil(containerNoArray.length / 3);
    let firstArray = containerNoArray.slice(0, chunkSize);
    let secondArray = containerNoArray.slice(chunkSize, chunkSize * 2);
    let thirdArray = containerNoArray.slice(chunkSize * 2);
    let containerNo1 = "";
    let containerNo2 = "";
    let containerNo3 = "";

    firstArray.forEach(con => { containerNo1 += con + "\n" });
    secondArray.forEach(con => { containerNo2 += con + "\n" });
    thirdArray.forEach(con => { containerNo3 += con + "\n" });

    // customer information
    let customerNameEn = billing.customerID ? billing.billingTo?.name?.toUpperCase() ?? blank : billing.customerName ? billing.customerName.toUpperCase() : blank;
    let address = billing.customerID ? billing.billingTo.address1 ? billing.billingTo.address1 : blank : blank;
    let attentionCustomer = billing.customerID ? billing.billingTo.contactName ? billing.billingTo.contactName : blank : blank;
    let telephoneCustomer = billing.customerID ? billing.billingTo.telephone1 ? billing.billingTo.telephone1 : blank : blank;
    let emailCustomer = billing.customerID ? billing.billingTo.email1 ? billing.billingTo.email1 : blank : blank;

    let attention = billing.attention ? billing.attention : attentionCustomer;
    let telephone = billing.telephone ? billing.telephone : telephoneCustomer;
    let email = billing.email ? billing.email : emailCustomer;

    // booking information
    let commodity = billing.booking.commodity != null ? billing.booking.commodity : blank;
    let mbl = billing.booking.mbl != null ? billing.booking.mbl : blank;
    let bookingNumber = billing.booking.bookingNumber != null ? billing.booking.bookingNumber : blank;
    let etdPOL = billing.booking.etdPOL ? this.datePip.formatdate(billing.booking.etdPOL, "dd-MMM-yy") : blank;
    let etaPOD = billing.booking.etaPOD ? this.datePip.formatdate(billing.booking.etaPOD, "dd-MMM-yy") : blank;
    let shipper = billing.booking.shipperExporterSeller ? billing.booking.shipperExporterSeller.name : blank;
    let consignee = billing.booking.consignee ? billing.booking.consignee.name : blank;
    let type = billing.booking.mode != null ? billing.booking.mode.value : blank;
    let billing_date = billing.billing_date != null ? this.datePip.formatdate(billing.billing_date, "dd-MMM-yy") : blank;
    let due_date = billing.due_date != null ? this.datePip.formatdate(billing.due_date, "dd-MMM-yy") : blank;
    let mode = billing.booking.mode != null ? billing.booking.mode.typeCode : "";
    let term = billing.booking.incoterm != null ? billing.booking.incoterm.value : blank;
    let pol = billing.booking.pol ? billing.booking.pol.port.toUpperCase() : blank;
    let pod = billing.booking.pod ? billing.booking.pod.port.toUpperCase() : blank;
    let border = billing.booking.border ? billing.booking.border.value.toUpperCase() : blank;

    let cbm = mode == 1 ? "/ " + cbmTotal.toLocaleString('en-US') + " " + cbmType : "";
    qty = quantityTotal.toLocaleString('en-US') + " " + qtyType + "/ " + gwTotal.toLocaleString('en-US') + " " + gwType + cbm;

    // billing information
    let revision = billing.numOfReject > 0 ? billing.numOfReject : 0;
    let invoiceNumber = billing.invoiceNumber ? billing.invoiceNumber : blank;
    // let user = billing.operation.firstName.toUpperCase();
    let userName = billing.operation.lastName.toUpperCase() + " " + billing.operation.firstName[0].toUpperCase() + billing.operation.firstName.substring(1).toLowerCase();
    let approveBy = billing.approveby ? billing.approveby.lastName.toUpperCase() + " " + billing.approveby.firstName[0].toUpperCase() + billing.approveby.firstName.substring(1).toLowerCase() : blank;
    // add mbl in file name
    let booking_number = billing.booking.bookingNumber ? billing.booking.bookingNumber : mbl;
    let mblNo = mode == 2 ? " - " + booking_number : "";
    let fileName = invoiceNumber + " - " + customerNameEn + mblNo + " - " + billing.CKSNFile + " - " + userName;
    let fileName_completed = invoiceNumber + " - " + billing.CKSNFile + " - " + billing_date + " - " + userName + " - " + approveBy + " - " + customerNameEn;
    let signatureName = billing.approveby ? billing.approveby.signatureName : "";

    // remark information
    let remark = billing.exchangeRate_remark ? billing.exchangeRate_remark.toLocaleString('en-US') : "0.00";
    let total_remark = billing.total_remark ? billing.total_remark.toLocaleString('en-US') : "0.00";
    let balance_remark = billing.balance_remark ? billing.balance_remark.toLocaleString('en-US') : "0.00";
    let tax_paid_remark = billing.tax_paid_remark ? billing.tax_paid_remark.toLocaleString('en-US') : "0.00";
    let tax_due_balance_KHR = Number(Number(billing.total_remark) - (Number(billing.balance_remark) + Number(billing.tax_paid_remark)));
    let tax_due_balance_USD = billing.exchangeRate_remark ? (Number(tax_due_balance_KHR) / billing.exchangeRate_remark).toFixed(2) : "0.00";

    //logo
    let logo = billing.isLogo == true ? {
      image: this.logo,
      width: 90,
    } : {};

    let heading = billing.isHeader == true ? {
      stack: [
        {
          text: this.nameEn,
          fontSize: 8,
          margin: [0, 10, 0, 2],
          bold: true,
        },
        {
          text: this.addressEn,
          fontSize: 7,
          margin: [0, 1],
        },
      ],
      margin: [0, 0, 90, 0], // [left, top, right, bottom]
      alignment: "center",
    } : {};

    let jobNumber = billing.jobNumber ?
      {
        text: [
          { text: "Job Number : " },
          { text: billing.jobNumber, fontSize: 7, bold: true }
        ]
      } : {};

    let incNumber = billing.incNumber ?
      {
        text: [
          { text: "Invoice Number : " },
          { text: billing.incNumber, fontSize: 7, bold: true }
        ]
      } : {};

    // main content
    let content: any = [];
    let footer: any = [];

    //content header
    let invoiceHeader: any = [
      //logo
      {
        columns: [
          logo,
          heading
        ],
        alignment: 'justify',
        margin: [0, -10, 0, 0],
      },

      //title
      {
        text: title,
        fontSize: 10,
        bold: true,
        alignment: "center",
        margin: [0, 12, 0, 10],
      },

      {
        columns: [
          {
            stack: [
              revision > 0 ? {
                text: [
                  { text: "Revision : " },
                  { text: revision }
                ],
                margin: [0, 2]
              } : {},
              {
                text: [
                  { text: "លេខវិក្កយបត្រ ", font: 'khmerFont' },
                  { text: "(Credit Note No) : " },
                  { text: invoiceNumber, bold: true }
                ],
                margin: [0, 2]
              },
              {
                text: [
                  { text: "កាលបរិច្ឆេទ ", font: 'khmerFont' },
                  { text: "(Date) : " },
                  { text: billing_date }
                ],
                margin: [0, 2]
              },
              {
                text: [
                  { text: "ថ្ងៃផុតកំណត់បង់ប្រាក់ ", font: 'khmerFont' },
                  { text: "(Due Date) : " },
                  { text: due_date }
                ],
                margin: [0, 2]
              },
              {
                text: [
                  jobNumber,
                ],
                margin: [0, 2],
              },
              {
                text: [
                  incNumber
                ],
                margin: [0, 2],
              }
            ],
            fontSize: 7,
            alignment: 'right',
          },
        ]
      },
    ];

    //Table items
    let tableItemCustomers;
    let tableItems;

    //customer content
    let tableCustomerHeader = [
      {
        text: [
          { text: "អតិថិជន ", font: 'khmerFont' },
          { text: "/ ", },
          { text: "Customer(Bill To): ", },
        ],
        margin: [0, 1],
        fontSize: 7,
        bold: true,
        fillColor: '#cccccc',
      },
      {
        text: [
          { text: "លេខយោង ", font: 'khmerFont' },
          { text: "(Shippment Information): ", },
        ],
        margin: [0, 1],
        fontSize: 7,
        bold: true,
        fillColor: '#cccccc',
      }
    ];

    //  booking table information
    let tableContentCustomer: any = [];
    tableContentCustomer.push(tableCustomerHeader);
    let itemCustomer: any = [
      [
        {
          stack: [
            {
              columns: [
                { text: "Client: ", width: 50 },
                { text: customerNameEn },
              ],
              margin: [0, 2]
            },
            {
              columns: [
                { text: "Address: ", width: 50 },
                { text: address },
              ],
              margin: [0, 2]
            },
            {
              columns: [
                { text: "Attn: ", width: 50 },
                { text: attention },
              ],
              margin: [0, 2]
            },
            {
              columns: [
                { text: "H/P: ", width: 50 },
                { text: telephone },
              ],
              margin: [0, 2]
            },
            {
              columns: [
                { text: "Email: ", width: 50 },
                { text: email },
              ],
              margin: [0, 2]
            },
          ],
          fontSize: 6,
        },
        {
          stack: [
            {
              columns: [
                { text: "Commodity: ", width: 60 },
                { text: commodity, font: 'khmerFont' },
              ],
              margin: [0, 2]
            },
            {
              columns: [
                { text: "Container Size: ", width: 60 },
                { text: containerSize },
              ],
              margin: [0, 2]
            },
            {
              columns: [
                { text: "QTY: ", width: 60 },
                { text: qty },
              ],
              margin: [0, 2]
            },
            {
              columns: [
                { text: mode == 1 ? "MBL: " : "Booking No: ", width: 60 },
                { text: mode == 1 ? mbl : bookingNumber },
              ],
              margin: [0, 2]
            },
            {
              columns: [
                { text: "Container No: ", width: 60 },
                containerNoArray.length <= 25 ? {
                  columns: [
                    { text: containerNo1, with: '34%', lineHeight: 1.4 },
                    { text: containerNo2, with: '33%', lineHeight: 1.4 },
                    { text: containerNo3, with: '33%', lineHeight: 1.4 },
                  ],
                } : { text: containerNo }
              ],
              margin: [0, 1]
            },

            mode != 1 ? {
              columns: [
                { text: "Loading Date: ", width: 60 },
                { text: loadingDate }
              ],
              margin: [0, 1]
            } : {},

            // mode != 1 ? {
            //   columns: [
            //     { text: "ETD: ", width: 60 },
            //     { text: etdPOL }
            //   ],
            //   margin: [0, 2]
            // } : {},
            // {
            //   columns: [
            //     { text: "POL: ", width: 60 },
            //     { text: pol },
            //   ],
            //   margin: [0, 2]
            // },
            // {
            //   columns: [
            //     { text: "ETA: ", width: 60 },
            //     { text: etaPOD },
            //   ],
            //   margin: [0, 2]
            // },
            // {
            //   columns: [
            //     { text: "POD: ", width: 60 },
            //     { text: pod },
            //   ],
            //   margin: [0, 2]
            // },
            {
              columns: [
                {
                  stack: [
                    {
                      columns: [
                        { text: "ETD: ", width: 60 },
                        { text: etdPOL }
                      ]
                    }
                  ],
                  margin: [0, 2]
                },
                {
                  stack: [
                    {
                      columns: [
                        { text: "POL: ", width: 50 },
                        { text: pol },
                      ]
                    }
                  ],
                  margin: [0, 2]
                }
              ],
              alignment: 'justify',
            },
            {
              columns: [
                {
                  stack: [
                    {
                      columns: [
                        { text: "ETA: ", width: 60 },
                        { text: etaPOD }
                      ]
                    }
                  ],
                  margin: [0, 2]
                },
                {
                  stack: [
                    {
                      columns: [
                        { text: "POD: ", width: 50 },
                        { text: pod },
                      ]
                    }
                  ],
                  margin: [0, 2]
                }
              ],
              // columnGap: 15,
              alignment: 'justify',
            },
            {
              columns: [
                { text: "BORDER: ", width: 60 },
                { text: border },
              ],
              margin: [0, 2]
            },
            {
              columns: [
                { text: "File No: ", width: 60 },
                { text: billing.CKSNFile },
              ],
              margin: [0, 2]
            },

            // mode != 1 ? {
            //   columns: [
            //     { text: "Term: ", width: 60 },
            //     { text: term }
            //   ],
            //   margin: [0, 2]
            // } : {},

            mode == 1 ? billing.isConsignee ? {
              columns: [
                { text: "Cnee: ", width: 60 },
                { text: consignee },
              ],
              margin: [0, 2]

            } : {}
              : {
                columns: [
                  { text: "Shipper: ", width: 60 },
                  { text: shipper },
                ],
                margin: [0, 2]
              },

            // {
            //   columns: [
            //     { text: "Type: ", width: 60 },
            //     { text: type },
            //   ],
            //   margin: [0, 2]
            // },

            {
              columns: [
                {
                  stack: [
                    {
                      columns: [
                        { text: "Type: ", width: 60 },
                        { text: type }
                      ]
                    }
                  ],
                  margin: [0, 2]
                },
                mode == 1 ? {
                  stack: [
                    {
                      columns: [
                        { text: "Term: ", width: 50 },
                        { text: term },
                      ]
                    }
                  ],
                  margin: [0, 2]
                } : {}
              ],
              alignment: 'justify',
            },
          ],
          fontSize: 6,
        }
      ],
    ];

    if (itemCustomer.length) {
      content = [];
      tableContentCustomer.push(...itemCustomer);
    }

    tableItemCustomers = [
      {
        style: { fontSize: 9 },
        table: {
          headerRows: 1,
          widths: [270, 270],
          body: tableContentCustomer,
        },
        layout: {
          hLineWidth: function () {
            return 0.1;
          },
          vLineWidth: function () {
            return 0.1;
          }
        }
      },
    ];

    //content header
    let tableHeader = [
      {
        text: [
          { text: "លរ" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "NO", fontSize: 6, },
        ],
        alignment: 'center',
        margin: [0, 2],
        bold: true,
        fillColor: '#cccccc',
      },
      {
        text: [
          { text: "បរិយាយមុខទំនិញ" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "DESCRIPTION", fontSize: 6, },
        ],
        alignment: 'center',
        margin: [0, 2],
        bold: true,
        fillColor: '#cccccc',
      },
      {
        text: [
          { text: "បរិមាណ" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "QTY", fontSize: 6, },
        ],
        alignment: 'center',
        margin: [0, 2],
        bold: true,
        fillColor: '#cccccc',
      },
      {
        text: [
          { text: "ថៃ្លមួយឯកតា" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "UNIT PRICE", fontSize: 6, },
        ],
        alignment: 'center',
        margin: [0, 2],
        bold: true,
        fillColor: '#cccccc',
      },
      {
        text: [
          { text: "សរុប" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "TOTAL", fontSize: 6, },
        ],
        alignment: 'center',
        margin: [0, 2],
        bold: true,
        fillColor: '#cccccc',
      },
    ];

    // blank cell
    let blank_cell = [
      { text: "", margin: [0, 5], },
      { text: "", margin: [0, 5], },
      { text: "", margin: [0, 5], },
      { text: "", margin: [0, 5], },
      { text: "", margin: [0, 5], }
    ]

    // reference invoice
    let reference = [
      [
        { text: "" },
        {
          text: billing.reference,
          fontSize: 6,
          bold: true,
          margin: [0, 2],
        },
        { text: "" },
        { text: "" },
        { text: "" }
      ],
    ];

    // remark amount
    let remarkAmount = [
      [
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
      ],
      [
        { text: "" },
        {
          text: "Remark:",
          bold: true,
          fontSize: 6,
          margin: [0, 1],
          decoration: 'underline',
        },
        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          text: "Exchange rate 1USD = " + remark + " Riel " + billing.remarkType,
          fontSize: 6,
          margin: [0, 1],
          italics: true,
        },
        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Total Import Custom Duty & Tax:",
              alignment: 'right',
              fontSize: 6,
              margin: [0, 1],
              width: 150,
            },
            {
              text: "KHR " + total_remark,
              alignment: 'right',
              fontSize: 6,
              margin: [0, 1],
              width: 92,
            },
          ],
          alignment: 'justify',
        },
        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Balance with customs' account (if any):",
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 150,
            },
            {
              text: "KHR " + balance_remark,
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 92,
            },
          ],
          alignment: 'justify',
        },

        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Custom duty & tax paid by Customer:",
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 150,
            },
            {
              text: "KHR " + tax_paid_remark,
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 92,
            },
          ],
          alignment: 'justify',
        },

        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Tax Due Balance in KHR:",
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 150,
            },
            {
              text: [
                { text: "KHR " },
                { text: tax_due_balance_KHR ? tax_due_balance_KHR.toLocaleString('en-US') : "0.00" }
              ],
              alignment: 'right',
              bold: true,
              margin: [0, 1],
              fontSize: 6,
              width: 92,
            },
          ],
          alignment: 'justify',
        },

        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Tax Due Balance in USD:",
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 150,
            },
            {
              text: "$ " + tax_due_balance_USD,
              alignment: 'right',
              bold: true,
              margin: [0, 1],
              fontSize: 6,
              width: 92,
            },
          ],
          alignment: 'justify',
        },

        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
      ],

    ];

    //Table content
    let tableContent: any = [];
    tableContent.push(tableHeader);
    let items: any = [];

    //Loop to display billing item
    billing.rateService.forEach((value: any, index: any) => {
      let description = value.Description ? " (" + value.Description + ")" : "";
      //Calculate price
      let unitPrice = value.Cost ? this.decimalPipe.transform(value.Cost, '1.2-3') : '0.00';
      let totalPrice: any = value.Cost * value.quantity;
      totalAmount = totalAmount + (Number(value.Cost) * Number(value.quantity));

      items.push([
        {
          text: index + 1,
          margin: [0, 2],
          alignment: 'center',
          fontSize: 6,
        },
        {
          text: value.ratesBilling.En_name + description,
          margin: [0, 2],
          fontSize: 6,
        },
        {
          text: value.quantity.toLocaleString('en-US'),
          margin: [0, 2],
          alignment: 'center',
          fontSize: 6,
        },
        {
          columns: [
            {
              text: "$",
              alignment: 'left',
              margin: [0, 2],
              fontSize: 6,
            },
            {
              text: unitPrice,
              margin: [0, 2],
              alignment: 'right',
              fontSize: 6,
            },
          ],
          alignment: 'justify',
        },

        {
          columns: [
            {
              text: "$",
              alignment: 'left',
              margin: [0, 2],
              fontSize: 6,
            },
            {
              text: totalPrice ? this.decimalPipe.transform(totalPrice, '1.2-2') : '0.00',
              margin: [0, 2],
              alignment: 'right',
              fontSize: 6,
            },
          ],
          alignment: 'justify',
        },
      ])
    });

    //footer
    let itemfooter: any = [
      [
        {
          text: userName,
          alignment: 'left',
          border: [false, false, false, false],
          fontSize: 6,
          colSpan: 2,
          margin: [-5, 2],
        },
        { text: "", border: [true, true, false, false] },
        { text: "", border: [true, true, false, false] },
        {
          text: "Grand Total:",
          margin: [0, 2],
          alignment: 'right',
          fontSize: 7,
          border: [false, true, true, true],
          bold: true,
        },
        {
          columns: [
            {
              text: "$",
              alignment: 'left',
              margin: [0, 2],
              fontSize: 6,
            },
            {
              text: totalAmount ? this.decimalPipe.transform(totalAmount, '1.2-2') : '0.00',
              margin: [0, 2],
              alignment: "right",
              fontSize: 6,
            },
          ],
          alignment: 'justify',
          bold: true,
        },

      ],
      [
        { text: "", border: [false, false, false, false] },
        { text: "", border: [false, false, false, false] },
        { text: "", border: [true, true, false, false] },
        {
          text: "Deposit:",
          margin: [0, 2],
          alignment: 'right',
          fontSize: 7,
          border: [false, true, true, true],
          bold: true,
        },
        {
          columns: [
            {
              text: "$",
              alignment: 'left',
              margin: [0, 2],
              fontSize: 6,
            },
            {
              text: billing.deposit ? this.decimalPipe.transform(billing.deposit, '1.2-2') : '0.00',
              margin: [0, 2],
              alignment: "right",
              fontSize: 6,
            },
          ],
          alignment: 'justify',
          bold: true,
        },

      ],
      [
        { text: "", border: [false, false, false, false] },
        { text: "", border: [false, false, false, false] },
        { text: "", border: [true, true, false, true] },
        {
          text: "Balance Due:",
          margin: [0, 2],
          alignment: 'right',
          fontSize: 7,
          border: [false, true, true, true],
          bold: true,
        },
        {
          columns: [
            {
              text: "$",
              alignment: 'left',
              margin: [0, 2],
              fontSize: 6,
            },
            {
              text: totalAmount - billing.deposit ? this.decimalPipe.transform((totalAmount - billing.deposit), '1.2-2') : '0.00',
              margin: [0, 2],
              alignment: "right",
              fontSize: 6,
            },
          ],
          alignment: 'justify',
          bold: true,
        },

      ],
    ]

    // push item to table
    if (items.length) {
      content = [];
      tableContent.push(...items);

      if (billing.reference) {
        tableContent.push(...reference)
      }

      if (!billing.isRemark && billing.reference) {
        tableContent.push(blank_cell);
      }

      if (billing.isRemark) {
        tableContent.push(...remarkAmount);
      }
    }

    if (itemfooter.length) {
      content = [];
      tableContent.push(...itemfooter)
    }

    tableItems = [
      {
        style: { fontSize: 9 },
        table: {
          headerRows: 1,
          widths: [20, 242, 50, 100, 104],
          body: tableContent,
        },
        layout: {
          hLineWidth: function () {
            return 0.1;
          },
          vLineWidth: function () {
            return 0.1;
          }
        }
      },
    ];

    //content footer
    let billNote: any = [
      {
        stack: [
          billing.isNotDeclaration ? {
            image: "not_for_declaration",
            width: 200,
            margin: [50, -50, 0, 0],
          } : {},
          {
            text: "*Notes:" + '\n',
            fontSize: 7,
            bold: true,
            margin: [0, 2],
          },
          {
            text: "(1) If any disagreement is not addressed within 7 days of the receipt of this document, it will be considered as accepted.",
            margin: [0, 2],
            fontSize: 7
          },
        ],
      },
    ];

    //bank info
    let bank_info: any = [
      {
        text: [
          { text: "1. " },
          { text: "ពត៌មានធនាគារសម្រាប់ការទូទាត់ ", font: 'khmerFont' },
          { text: "/ Bank information for payment:" },
        ],
        margin: [0, 2],
        fontSize: 7,
      },
      {
        stack: [
          {
            columns: [
              {
                text: "ឈ្មោះគណនី",
                font: 'khmerFont',
                fontSize: 7,
                width: 60,
              },
              {
                text: "Beneficiary Name:",
                fontSize: 7,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.beneficiary_name : "",
                fontSize: 7,
                // width: 200,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: "លេខគណនី",
                font: 'khmerFont',
                fontSize: 7,
                width: 60,
              },
              {
                text: "Account Number:",
                fontSize: 7,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.acc_number : "",
                fontSize: 7,
                width: 150,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: [
                  {
                    text: "លេខ ",
                    font: 'khmerFont',
                  },
                  {
                    text: "SWIFT"
                  }
                ],
                fontSize: 7,
                width: 60,
              },
              {
                text: "Swift Code:",
                fontSize: 7,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.swift_code : "",
                fontSize: 7,
                width: 150,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: "ឈ្មោះធនាគារ",
                font: 'khmerFont',
                fontSize: 7,
                width: 60,
              },
              {
                text: "Beneficiary Bank Name:",
                fontSize: 7,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.bank_name : "",
                fontSize: 7,
                width: 150,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: "អាស័យដ្ឋានធនាគារ",
                font: 'khmerFont',
                fontSize: 7,
                width: 60,
              },
              {
                text: "Bank Address:",
                fontSize: 7,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.bank_address : "",
                fontSize: 7,
                width: 300,
              }
            ],
            alignment: 'justify',
          },
        ],
        margin: [15, 2],
        bold: true,
      },
      {
        text: "2. All transactions are subject to the Company's Standard Trading Conditions (copy is available upon request)," + '\n' +
          "which in certain circumstances limit or exempt the Company's liability.",
        margin: [0, 2, 0, 10],
        fontSize: 7
      },
    ];

    // signature
    let signature: any = [
      (billing.billingStatusID == this.billingStatusApproveID ||
        billing.billingStatusID == this.billingStatusCompleteID) &&
        signatureName
        ?
        {
          image: signatureName,
          width: 80,
          alignment: 'right',
          margin: [0, 0, 5, -12]
        } : {},
      {
        text: "-----------------------------------------" + "\n",
        alignment: 'right',
      },
      {
        text: "AUTHORIZE SIGNATURE",
        fontSize: 6,
        alignment: 'right',
        margin: [0, 0, 17, 0],
      }
    ];

    //footer info
    let billFooter: any = [
      {
        text: [
          { text: "Contact Number: 855-(0)86 4521 68     Email: customercare@cksntransport.com     Website: www.cksntransport.com" + "\n" },
          { text: "Building#168, Lot 561, St.1980, Sangkat Phnom Penh Thmey, Khan Sensok, Phnom Penh City, Kingdom of Cambodia." + "\n" },
          { text: "Your Trusted Transport Partner.", bold: true }
        ],
        fontSize: 7,
        alignment: 'center',
      },
    ]

    //push element to the contents
    content.push(invoiceHeader);
    content.push([
      {
        text: '  ',
        fontSize: 6,
        margin: [0, 2, 0, 0],
      },
    ]);
    content.push(tableItemCustomers)
    content.push([
      {
        text: '  ',
        fontSize: 6,
        margin: [0, 3, 0, 0],
      },
    ]);
    content.push(tableItems);
    content.push([
      {
        text: '  ',
        fontSize: 6,
        margin: [0, 4, 0, 0],
      },
    ]);
    content.push(billNote);
    content.push([
      {
        text: '  ',
        fontSize: 6,
        margin: [0, 2, 0, 0],
      },
    ]);

    if (billing.isBankAccount) {
      content.push(bank_info)
    }
    content.push([
      (billing.billingStatusID == this.billingStatusApproveID ||
        billing.billingStatusID == this.billingStatusCompleteID) &&
        signatureName
        ? {
          text: '',
          fontSize: 6,
          margin: [0, 2, 0, 0],
        } : {
          text: '  ',
          fontSize: 6,
          margin: [0, 20, 0, 0],
        },
    ]);
    content.push(signature)
    content.push([
      {
        text: '  ',
        fontSize: 6,
        margin: [0, 15, 0, 0],
      },
    ]);

    if (billing.isFooter) {
      footer.push(billFooter)
    }

    var dd = {
      info: {
        title: billing.billingStatusID == this.billingStatusCompleteID ? fileName_completed : fileName,
        // author: 'john doe',
        // subject: 'subject of document',
        // keywords: 'keywords for document',
      },
      pageSize: 'A4',
      pageOrientation: 'portrait',
      pageMargins: [20, 30],
      content: content,
      images: this.imageVars,
      styles: {
        organizationNameKH: {
          fontSize: 16,
          bold: true,
          font: 'khmerFont',
        },
      },

      footer: (currentPage, pageCount) => {
        var textFooter = {
          layout: "noBorders",
          fontSize: 8,
          margin: [95, -20, 5, 0],
          table: {
            body: [footer,
              // [
              //   { text: "Page  " + currentPage.toString() + " of " + pageCount },
              // ]
            ],
          }
        };

        return textFooter;
      },

      defaultStyle: {
        fontSize: 9,
        lineHeight: 1,
        color: '#000',
        font: 'Roboto',
      },
    };

    // download and print page
    if (billing.isDownload) {
      await this.simulatePdfGenerationExpense(dd, index);
      return this.completedDownloads;

    } else {
      pdfMake.createPdf(dd).print();
    }

  }

  //#region Tax Invoice(CKS)
  async onPrintBillingTaxinvoice(billing: BillingModuleRequest, index: number) {
    let title = billing.billingType.value;
    let titleKh = "វិក្កយបត្រអាករ"
    let baseUrl = window.location.origin;

    //font
    (<any>pdfMake).fonts = {
      khmerFont: {
        normal: baseUrl + '/assets/fonts/Hanuman-Regular.ttf',
        bold: baseUrl + '/assets/fonts/Hanuman-Bold.ttf',
      },
      khmerOSMuol: {
        normal: baseUrl + '/assets/fonts/KhmerOSmuol.ttf',
        bold: baseUrl + '/assets/fonts/KhmerOSmuol.ttf',
      },
      khmerMuol: {
        normal: baseUrl + '/assets/fonts/KhmerMuol.ttf',
        bold: baseUrl + '/assets/fonts/KhmerMuol.ttf',
      },
      khmerOSbattambang: {
        normal: baseUrl + '/assets/fonts/KhmerOSBattambang-Regular.ttf',
        bold: baseUrl + '/assets/fonts/KhmerOSBattambang-Bold.ttf',
      },
      Quicksand: {
        normal: baseUrl + '/assets/fonts/Quicksand-Regular.ttf',
        bold: baseUrl + '/assets/fonts/Quicksand-Bold.ttf',
      },
      Noto: {
        normal: baseUrl + '/assets/fonts/NotoSansSC-Regular.otf',
      },
      Roboto: {
        normal: baseUrl + '/assets/fonts/Roboto-Regular.ttf',
        bold: baseUrl + '/assets/fonts/Roboto-Bold.ttf',
        italics: baseUrl + '/assets/fonts/Roboto-Italic.ttf',
      },
    };

    let logo = billing.isLogo == true ? {
      image: this.logo,
      width: 90,
    } : {};

    let heading = billing.isHeader == true ? {
      text: [
        {
          text: this.nameKh,
          fontSize: 7,
          bold: true,
          font: 'khmerOSMuol',
          margin: [8, 0]
        },
        { text: '\n' },
        {
          text: this.nameEn,
          fontSize: 7,
          bold: true,
        },
        { text: '\n' },
        {
          text: [
            {
              text: [
                {
                  text: "លេខអត្តសញ្ញាណកម្ម អតប ",
                  font: 'khmerFont',
                  fontSize: 6,
                },
                {
                  text: "(VAT TIN) : " + this.vatNo,
                  fontSize: 6,
                }
              ],
            },
            { text: '\n' },
            {
              text: this.addressKh,
              font: 'khmerFont',
              fontSize: 6,
            }
          ],
          // fontSize: 5,
        },
      ],
      margin: [110, 0, 0, 0], // [left, top, right, bottom]
    } : {};

    let blank = "N/A"
    let containerList = billing.booking.container;
    let container = "";
    let containerSize = "";
    let qty = "";

    let quantityTotal = 0;
    let gwTotal = 0;
    let cbmTotal = 0;
    let qtyType = "";
    let gwType = "";
    let cbmType = "";
    let totalAmount = 0;
    let totalVat = 0;
    let totalGrand = 0;

    // customer information
    let customerNameKh = billing.customerID ? billing.billingTo.nameKH ? billing.billingTo.nameKH : blank : billing.booking.customer.nameKH ? billing.booking.customer.nameKH : blank;
    let customerNameEn = billing.customerID ? billing.billingTo.name.toUpperCase() : billing.customerName ? billing.customerName.toUpperCase() : blank;
    let address = billing.customerID ? billing.billingTo.address1 ? billing.billingTo.address1 : blank : blank;
    let addressKh = billing.customerID ? billing.billingTo.address2 ? billing.billingTo.address2 : blank : blank;
    let vatNoCustomer = billing.customerID ? billing.billingTo.VATNo ? billing.billingTo.VATNo : blank : blank;
    let vatno = billing.vatNo ? billing.vatNo : vatNoCustomer;

    // booking information
    let billing_date = billing.billing_date != null ? this.datePip.formatdate(billing.billing_date, "dd-MMM-yy") : blank;
    let due_date = billing.due_date != null ? this.datePip.formatdate(billing.due_date, "dd-MMM-yy") : blank;
    let type = billing.booking.mode ? billing.booking.mode.value : blank;
    let mbl = billing.booking.mbl ? billing.booking.mbl : blank;
    let hbl = billing.booking.hbl ? billing.booking.hbl : blank;
    let bookingNumber = billing.booking.bookingNumber ? billing.booking.bookingNumber : blank;
    let commodity = billing.booking.commodity ? billing.booking.commodity : blank;
    let consignee = billing.booking.consignee ? billing.booking.consignee.name : blank;
    let shipper = billing.booking.shipperExporterSeller ? billing.booking.shipperExporterSeller.name : blank;
    let pol = billing.booking.pol ? billing.booking.pol.port.toUpperCase() : blank;
    let pod = billing.booking.pod ? billing.booking.pod.port.toUpperCase() : blank;
    let etaPOD = billing.booking.etaPOD ? this.datePip.formatdate(billing.booking.etaPOD, "dd-MMM-yy") : blank;
    let etdPOL = billing.booking.etdPOL ? this.datePip.formatdate(billing.booking.etdPOL, "dd-MMM-yy") : blank;
    let mode = billing.booking.mode != null ? billing.booking.mode.typeCode : "";
    let shippingMode = billing.booking.mode ? billing.booking.mode.value : "";
    let border = billing.booking.border ? billing.booking.border.value.toUpperCase() : blank;
    // remark information
    let remark = billing.exchangeRate_remark ? billing.exchangeRate_remark.toLocaleString('en-US') : "0.00";
    let total_remark = billing.total_remark ? billing.total_remark.toLocaleString('en-US') : "0.00";
    let balance_remark = billing.balance_remark ? billing.balance_remark.toLocaleString('en-US') : "0.00";
    let tax_paid_remark = billing.tax_paid_remark ? billing.tax_paid_remark.toLocaleString('en-US') : "0.00";
    let tax_due_balance_KHR = Number(Number(billing.total_remark) - (Number(billing.balance_remark) + Number(billing.tax_paid_remark)));
    let tax_due_balance_USD = billing.exchangeRate_remark ? (Number(tax_due_balance_KHR) / billing.exchangeRate_remark).toFixed(2) : "0.00";

    // check shipping mode
    this.checkMode = await this.onCheckShippingMode(shippingMode);

    //generate container, size, qty, qty type
    containerList.forEach(con => {
      quantityTotal += con.quantity;
      gwTotal += con.gw;
      cbmTotal += con.cbm;
      qtyType = con.quantityUnitType ? con.quantityUnitType.value : blank
      gwType = con.gwUnitType ? con.gwUnitType.value : blank
      cbmType = con.cbmUnitType ? con.cbmUnitType.value : blank

      let conList = containerList.filter(cl => (cl.containerSize.toLowerCase() == con.containerSize.toLowerCase()) && con.isActive == 1);
      if (conList.length > 1) {
        for (let i = 1; i < conList.length; i++) {
          conList[i].isActive = 0;
        }
      }

      if (conList.length >= 1) {
        container += conList.length + "x" + con.containerSize + "/ ";
      }

    });

    containerSize = container ? container.slice(0, -2) : blank;
    let containerNo = billing.container ? billing.container : blank;
    let cbm = mode == 1 ? "/ " + cbmTotal.toLocaleString('en-US') + " " + cbmType : "";
    qty = quantityTotal.toLocaleString('en-US') + " " + qtyType + "/ " + gwTotal.toLocaleString('en-US') + " " + gwType + cbm;
    // split container from text to array
    let containerNoArray = containerNo !== blank ? containerNo.split("/ ") : [];
    let chunkSize = Math.ceil(containerNoArray.length / 3);
    let firstArray = containerNoArray.slice(0, chunkSize);
    let secondArray = containerNoArray.slice(chunkSize, chunkSize * 2);
    let thirdArray = containerNoArray.slice(chunkSize * 2);
    let containerNo1 = "";
    let containerNo2 = "";
    let containerNo3 = "";
    firstArray.forEach(con => { containerNo1 += con + "\n" });
    secondArray.forEach(con => { containerNo2 += con + "\n" });
    thirdArray.forEach(con => { containerNo3 += con + "\n" });
    // billing information
    let revision = billing.numOfReject > 0 ? billing.numOfReject : 0;
    let invoiceNumber = billing.invoiceNumber ? billing.invoiceNumber : blank;
    // let user = billing.operation.firstName.toUpperCase();
    let userName = billing.operation.lastName.toUpperCase() + " " + billing.operation.firstName[0].toUpperCase() + billing.operation.firstName.substring(1).toLowerCase();
    let approveBy = billing.approveby ? billing.approveby.lastName.toUpperCase() + " " + billing.approveby.firstName[0].toUpperCase() + billing.approveby.firstName.substring(1).toLowerCase() : blank;
    // add mbl in file name
    let booking_number = billing.booking.bookingNumber ? billing.booking.bookingNumber : blank;
    let mblNo = mode == 2 && !this.checkMode ? " - " + booking_number : "";
    let fileName = invoiceNumber + " - " + customerNameEn + mblNo + " - " + billing.CKSNFile + " - " + userName;
    let fileName_completed = invoiceNumber + " - " + billing.CKSNFile + " - " + billing_date + " - " + userName + " - " + approveBy + " - " + customerNameEn;

    //main content
    let content: any = [];

    //content header
    let invoiceHeader: any = [
      //header and logo
      {
        alignment: 'justify',
        columns: [
          logo,
          heading
        ],
        margin: [0, -10, 0, 0],
      },

      //title
      {
        text: [
          { text: titleKh + '\n', font: 'khmerFont', fontSize: 9, },
          { text: title, fontSize: 8, },
        ],
        bold: true,
        alignment: "center",
        margin: [0, 12, 0, 12],
      },

      {
        columns: [
          {
            stack: [
              {
                columns: [
                  {
                    text: "ឈ្មោះក្រុមហ៊ុន ឬអតិថិជន : ",
                    font: 'khmerFont',
                    fontSize: 6,
                    margin: [0, 3],
                    width: 90,
                  },
                  customerNameKh != blank ? {
                    text: customerNameKh,
                    bold: true,
                    font: 'khmerOSbattambang',
                    fontSize: 6,
                    width: 250,
                  } : { text: customerNameKh, fontSize: 6, margin: [0, 3] }
                ],
                alignment: 'justify',
              },

              {
                columns: [
                  {
                    text: "Customer : ",
                    width: 90,
                  },
                  {
                    text: customerNameEn,
                    fontSize: 6,
                    width: 250,
                  }
                ],
                alignment: 'justify',
              },

              {
                columns: [
                  {
                    text: "Address : ",
                    margin: [0, 2],
                    width: 90,
                  },
                  {
                    stack: [
                      addressKh != blank ? {
                        text: addressKh,
                        font: 'khmerFont',
                        fontSize: 6,
                      } : {},
                      address != blank ? {
                        text: address,
                        margin: [0, 1],
                        fontSize: 6,
                      } : {},

                      (addressKh == blank && address == blank) ? {
                        text: blank,
                        margin: [0, 1],
                        fontSize: 6,
                      } : {},
                    ],
                    margin: [0, 1],
                    width: 250,
                  },
                ],
                margin: [0, 1],
                alignment: 'justify',
              },

              {
                columns: [
                  {
                    text: [
                      { text: "លេខអត្តសញ្ញាណកម្មអតប ", font: 'khmerFont' },
                      { text: "(VAT TIN) : " },
                    ],
                    margin: [0, 2],
                    width: 90,
                  },
                  {
                    text: vatno,
                    fontSize: 6,
                    margin: [0, 2],
                    width: 250,
                  }
                ],
                margin: [0, 2, 0, 6],
                alignment: 'justify',
              },
            ],
            alignment: "left",
            width: 380,
          },

          {
            stack: [
              revision > 0 ? {
                columns: [
                  {
                    stack: [
                      { text: "Revision : ", margin: [0, 2], },
                    ],
                    alignment: 'right'
                  },
                  { text: revision, margin: [0, 2], }
                ],
                margin: [0, 2],
                alignment: 'justify',
              } : {},
              {
                columns: [
                  {
                    stack: [
                      { text: "លេខវិក្កយបត្រ : ", font: 'khmerFont', },
                      { text: "Invoice No : ", margin: [0, 2], },
                    ],
                    alignment: 'right'
                  },
                  { text: invoiceNumber, margin: [0, 7], bold: true }
                ],
                margin: [0, 2],
                alignment: 'justify',
              },
              {
                columns: [
                  {
                    stack: [
                      { text: "កាលបរិច្ឆេទ : ", font: 'khmerFont', },
                      { text: "Date : ", margin: [0, 2], },
                    ],
                    alignment: 'right'
                  },
                  { text: billing_date, margin: [0, 7], }
                ],
                margin: [0, 2],
                alignment: 'justify',
              },
              {
                columns: [
                  {
                    stack: [
                      { text: "ថ្ងៃផុតកំណត់បង់ប្រាក់ : ", font: 'khmerFont', },
                      { text: "Due Date : ", margin: [0, 2], },
                    ],
                    alignment: 'right'
                  },
                  { text: due_date, margin: [0, 7], }
                ],
                margin: [0, 2],
                alignment: 'justify',
              },

              //Job Number
              billing.jobNumber ? {
                columns: [
                  { text: "Job Number : ", alignment: 'right' },
                  { text: billing.jobNumber, fontSize: 6, bold: true }
                ],
                margin: [0, 2],
                alignment: 'justify',
              } : {},

              billing.incNumber ?
                {
                  columns: [
                    { text: "Invoice Number : ", alignment: 'right' },
                    { text: billing.incNumber, fontSize: 6, bold: true }
                  ],
                  margin: [0, 2, 0, 6],
                  alignment: 'justify',
                } : {}
            ],
            width: 160,
          },
        ],
        fontSize: 6,
        columnGap: 15,
      },
    ];

    //Table items
    let tableBookingInfo;
    let tableItems;

    //Table content customer
    let tableContentCustomer: any = [];
    let bookInfo: any = [
      [
        {
          stack: [
            {
              columns: [
                { text: "POL : ", width: 40 },
                { text: pol },
              ],
              margin: [0, 1]
            },
            {
              columns: [
                { text: "POD : ", width: 40 },
                { text: pod },
              ],
              margin: [0, 1]
            },
          ],
          fontSize: 6,
        },
        {
          stack: [
            {
              columns: [
                { text: "ETD : ", width: 40 },
                { text: etdPOL },
              ],
              margin: [0, 1]
            },
            {
              columns: [
                { text: "ETA : ", width: 40 },
                { text: etaPOD },
              ],
              margin: [0, 1]
            },
          ],
          fontSize: 6,
        },
        {
          columns: [
            { text: mode == 1 ? "CNEE : " : "Shipper : ", width: 30 },
            { text: mode == 1 ? consignee : shipper },
          ],
          fontSize: 6,
          margin: [0, 1],
        }
      ],
      [
        {
          stack: [
            mode != 2 ? {
              columns: [
                { text: "BL# : ", width: 40 },
                { text: mbl },
              ],
              margin: [0, 1],
            } : {},
            mode == 2 && !this.checkMode ? {
              columns: [
                { text: "Booking No : ", width: 40 },
                { text: bookingNumber },
              ],
              margin: [0, 1],
            } : {},
            mode == 2 && this.checkMode ? {
              columns: [
                { text: "MBL : ", width: 40 },
                { text: mbl, font: 'khmerFont' },
              ],
              margin: [0, 1],
            } : {},
            mode == 2 && this.checkMode ? {
              columns: [
                { text: "HBL : ", width: 40 },
                { text: hbl, font: 'khmerFont' },
              ],
              margin: [0, 1],
            } : {},
          ],
          fontSize: 6,
        },
        {
          columns: [
            { text: "COMMODITY : ", width: 40 },
            { text: commodity, font: 'khmerFont' },
          ],
          fontSize: 6,
          margin: [0, 1],
        },
        {
          columns: [
            { text: "FILE : ", width: 30 },
            { text: billing.CKSNFile },
          ],
          fontSize: 6,
          margin: [0, 1],
        }
      ],
      [
        {
          stack: [
            {
              columns: [
                { text: "CTNR# : ", width: 40 },
                { text: containerSize }
              ]
            },
            containerNoArray.length <= 25 ? {
              columns: [
                { text: "", width: 40 },
                { text: containerNo1, with: '34%', lineHeight: 1.4, },
                { text: containerNo2, with: '33%', lineHeight: 1.4, },
                { text: containerNo3, with: '33%', lineHeight: 1.4, },
              ],
              margin: [0, 1],
            } : {
              columns: [
                // { text: "", width: 40 },
                { text: containerNo }
              ],
              margin: [0, 1],
            }
          ],
          fontSize: 6
        },
        {
          columns: [
            { text: "Q'TY : ", width: 40 },
            { text: qty },
          ],
          fontSize: 6,
          margin: [0, 1],
        },
        {
          stack: [
            {
              columns: [
                { text: "TYPE : ", width: 30 },
                { text: type },
              ],
              margin: [0, 1],
            },
            mode != 2 || !this.checkMode ? {
              columns: [
                { text: "BORDER : ", width: 30 },
                { text: border },
              ],
              margin: [0, 1]
            } : {},
          ],
          fontSize: 6,
        },

      ],
    ];

    if (bookInfo.length) {
      content = [];
      tableContentCustomer.push(...bookInfo);
    }

    tableBookingInfo = [
      {
        style: { fontSize: 9 },
        table: {
          headerRows: 1,
          widths: [195, 171, 169],
          // widths: [225, 140, 170],
          body: tableContentCustomer,
        },
        layout: {
          hLineWidth: function () {
            return 0.1;
          },
          vLineWidth: function () {
            return 0.1;
          }
        }
      },
    ];

    //content body table header
    let tableHeader = [
      {
        text: [
          { text: "លរ" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "No", fontSize: 6, },
        ],
        alignment: 'center',
        bold: true,
      },
      {
        text: [
          { text: "បរិយាយមុខទំនិញ និង សេវា" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "Description", fontSize: 6, },
        ],
        alignment: 'center',
        bold: true,
      },
      {
        text: [
          { text: "បរិមាណ" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "Quantity", fontSize: 6, },
        ],
        alignment: 'center',
        bold: true,
      },
      {
        text: [
          { text: "តម្លៃឯកតា" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "Rate", fontSize: 6, },
        ],
        alignment: 'center',
        bold: true,
      },
      {
        text: [
          { text: "តម្លៃសរុប" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "Amount", fontSize: 6, },
        ],
        alignment: 'center',
        bold: true,
      },
      customerNameEn == this.fuchs_cambodia ? {
        text: [
          { text: "អាករបន្ថែម១០%" + '\n', font: 'khmerFont', fontSize: 7 },
          { text: "បន្ទុករបស់រដ្ឋ" + '\n', font: 'khmerFont', fontSize: 6 },
          { text: "VAT @10% (State Charge)", fontSize: 5, },
        ],
        alignment: 'center',
        bold: true,
      } : {
        text: [
          { text: "អាករបន្ថែម" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "10%", fontSize: 6, },
        ],
        alignment: 'center',
        bold: true,
      },
      {
        text: [
          { text: "សរុប" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "Total", fontSize: 6, },
        ],
        alignment: 'center',
        bold: true,
      },
    ];

    // remark amount
    let remarkAmount = [
      [
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
      ],
      [
        { text: "" },
        {
          text: "Remark:",
          bold: true,
          fontSize: 6,
          margin: [0, 1],
          decoration: 'underline',
        },
        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          text: "Exchange rate 1USD = " + remark + " Riel " + billing.remarkType,
          fontSize: 6,
          margin: [0, 1],
          italics: true,
        },
        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Total Import Custom Duty & Tax:",
              alignment: 'right',
              fontSize: 6,
              margin: [0, 1],
              width: 150,
            },
            {
              text: "KHR " + total_remark,
              alignment: 'right',
              fontSize: 6,
              margin: [0, 1],
              width: 95,
            },
          ],
          alignment: 'justify',
        },
        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Balance with customs' account (if any):",
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 150,
            },
            {
              text: "KHR " + balance_remark,
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 95,
            },
          ],
          alignment: 'justify',
        },

        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Custom duty & tax paid by Customer:",
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 150,
            },
            {
              text: "KHR " + tax_paid_remark,
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 95,
            },
          ],
          alignment: 'justify',
        },

        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Tax Due Balance in KHR:",
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 150,
            },
            {
              text: [
                { text: "KHR " },
                { text: tax_due_balance_KHR ? tax_due_balance_KHR.toLocaleString('en-US') : "0.00" }
              ],
              alignment: 'right',
              bold: true,
              margin: [0, 1],
              fontSize: 6,
              width: 95,
            },
          ],
          alignment: 'justify',
        },

        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Tax Due Balance in USD:",
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 150,
            },
            {
              text: "$ " + tax_due_balance_USD,
              alignment: 'right',
              bold: true,
              margin: [0, 1],
              fontSize: 6,
              width: 95,
            },
          ],
          alignment: 'justify',
        },

        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
      ],

    ];

    let tableContent: any = [];
    tableContent.push(tableHeader);
    let items: any = [];

    //Loop to display billing item
    billing.rateService.forEach((value: any, index: any) => {
      let description = value.Description ? " (" + value.Description + ")" : "";
      //Calculate price
      let unitPrice = value.Cost ? this.decimalPipe.transform(value.Cost, '1.2-3') : '0.00';
      //total Amount
      let totalPrice: any = Number(value.Cost) * Number(value.quantity);
      totalAmount = totalAmount + (Number(value.Cost) * Number(value.quantity))
      //total VAT
      // let totalVatItemNum = (Number(value.Cost) * Number(value.quantity)) * Number(billing.vat) / 100
      totalVat = totalVat + Number(value.vatAmount)
      //total
      let total: any = Number(totalPrice) + Number(value.vatAmount)
      totalGrand = Number(totalGrand) + Number(total)

      items.push([
        {
          text: index + 1,
          margin: [0, 1],
          alignment: 'center',
          fontSize: 6,
        },
        {
          columns: [
            {
              text: value.ratesBilling.Kh_name,
              font: 'khmerFont',
              fontSize: 7,
              width: 120,
            },
            { text: "  " },
            {
              text: value.ratesBilling.En_name + description,
              fontSize: 6,
              width: 120,
              margin: [0, 2],
            },
          ],
        },

        {
          text: value.quantity.toLocaleString('en-US'),
          margin: [0, 1],
          alignment: 'center',
          fontSize: 6,
        },
        {
          columns: [
            {
              text: "$",
              alignment: 'left',
              margin: [0, 1],
              fontSize: 6,
              width: 5,
            },
            {
              text: unitPrice,
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 47,
            },
          ],
          alignment: 'justify',
        },
        {
          columns: [
            {
              text: "$",
              alignment: 'left',
              margin: [0, 1],
              fontSize: 6,
              with: 5
            },
            {
              text: totalPrice ? this.decimalPipe.transform(totalPrice, '1.2-2') : '0.00',
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 47,
            },
          ],
          alignment: 'justify',
        },
        {
          columns: [
            {
              text: "$",
              alignment: 'left',
              margin: [0, 1],
              fontSize: 6,
              width: 5,
            },
            {
              text: value.vatAmount ? this.decimalPipe.transform(value.vatAmount, '1.2-2') : '-',
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 47,
            },
          ],
          alignment: 'justify',
        },

        {
          columns: [
            {
              text: "$",
              alignment: 'left',
              margin: [0, 1],
              fontSize: 6,
              width: 5,
            },
            {
              text: total ? this.decimalPipe.transform(total, '1.2-2') : '0.00',
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 47,
            },
          ],
          alignment: 'justify',
        },
      ])
    });

    //footer
    let itemfooter: any = [
      [
        {
          text: userName,
          border: [false, false, false, false],
          fontSize: 6,
          colSpan: 2,
          margin: [-5, 1],
        },
        { text: "", border: [false, false, false, false] },
        {
          text: [
            { text: "សរុបរួម ", font: 'khmerFont' },
            { text: "Grand Total (USD)" }
          ],
          fontSize: 6,
          alignment: 'right',
          border: [false, false, false, false],
          bold: true,
          colSpan: 2
        },
        { text: "", border: [false, false, false, false] },

        //total amount
        {
          columns: [
            {
              text: "$",
              margin: [0, 1],
              alignment: "left",
              fontSize: 6,
              width: 5,
            },
            {
              text: totalAmount ? this.decimalPipe.transform(totalAmount, '1.2-2') : '0.00',
              margin: [0, 1],
              alignment: "right",
              fontSize: 6,
              width: 47,
            },
          ],
          alignment: 'justify',
          bold: true,
        },

        //total VAT
        {
          columns: [
            {
              text: "$",
              alignment: "left",
              fontSize: 6,
              margin: [0, 1],
              width: 5,
            },
            {
              text: totalVat ? this.decimalPipe.transform(totalVat, '1.2-2') : '0.00',
              alignment: "right",
              margin: [0, 1],
              fontSize: 6,
              width: 47,
            },
          ],
          alignment: 'justify',
          bold: true,
        },

        //Grand total
        {
          columns: [
            {
              text: "$",
              margin: [0, 1],
              alignment: "left",
              fontSize: 6,
              width: 5,
            },
            {
              text: totalGrand ? this.decimalPipe.transform(totalGrand, '1.2-2') : '0.00',
              margin: [0, 1],
              alignment: "right",
              fontSize: 6,
              width: 47,
            },
          ],
          alignment: 'justify',
          bold: true,
        },

      ],

      [
        { text: "", border: [false, false, false, false] },
        { text: "", border: [false, false, false, false], },
        {
          text: [
            { text: "សរុបប្រាក់រៀល ", font: 'khmerFont' },
            { text: "Grand Total (Riel)" }
          ],
          fontSize: 6,
          alignment: 'right',
          border: [false, false, false, false],
          bold: true,
          colSpan: 2
        },
        { text: "", border: [false, false, false, false] },
        // total amount in riel
        {
          columns: [
            {
              text: "R",
              margin: [0, 1],
              alignment: "left",
              fontSize: 6,
              width: 5,
            },
            {
              text: (totalAmount * billing.exchangeRate) ? this.decimalPipe.transform((totalAmount * billing.exchangeRate), '1.0-0') : '0.00',
              margin: [0, 1],
              alignment: "right",
              fontSize: 6,
              width: 47,
            },
          ],
          alignment: 'justify',
          bold: true,
        },

        //total VAT in riel
        {
          columns: [
            {
              text: "R",
              margin: [0, 1],
              alignment: "left",
              fontSize: 6,
              width: 5,
            },
            {
              text: (totalVat * billing.exchangeRate) ? this.decimalPipe.transform((totalVat * billing.exchangeRate), '1.0-0') : '0.00',
              margin: [0, 1],
              alignment: "right",
              fontSize: 6,
              width: 47,
            },
          ],
          alignment: 'justify',
          bold: true,
        },

        //total Grand in riel
        {
          columns: [
            {
              text: "R",
              margin: [0, 1],
              alignment: "left",
              fontSize: 6,
              width: 5,
            },
            {
              text: (totalGrand * billing.exchangeRate) ? this.decimalPipe.transform((totalGrand * billing.exchangeRate), '1.0-0') : '0.00',
              margin: [0, 1],
              alignment: "right",
              fontSize: 6,
              width: 47,
            },
          ],
          alignment: 'justify',
          bold: true,
        },

      ],
      [
        { text: "", border: [false, false, false, false] },
        { text: "", border: [false, false, false, false] },//left top  right bottom
        {
          text: [
            { text: "អត្រាប្តូរប្រាក់រៀល ", font: 'khmerFont' },
            { text: "(1USD = Riel)" }
          ],
          fontSize: 6,
          alignment: 'right',
          border: [false, false, false, false],
          bold: true,
          colSpan: 2
        },
        { text: "", border: [false, false, false, false] },
        {
          columns: [
            {
              text: "R",
              margin: [0, 1],
              alignment: "left",
              fontSize: 6,
              width: 5,
            },
            {
              text: billing.exchangeRate ? billing.exchangeRate.toLocaleString('en-US') : "",
              margin: [0, 1],
              alignment: "right",
              fontSize: 6,
              width: customerNameEn == this.fuchs_cambodia ? 175 : 165,
            },
          ],
          bold: true,
          alignment: 'justify',
          colSpan: 3
        },
        { text: "", border: [false, false, false, false] },
        { text: "", border: [false, false, false, false] },

      ],
    ]

    if (items.length) {
      content = [];
      tableContent.push(...items);

      if (billing.isRemark) {
        tableContent.push(...remarkAmount);
      }
    }

    if (itemfooter.length) {
      content = [];
      tableContent.push(...itemfooter)
    }

    let widths_customer = customerNameEn == this.fuchs_cambodia ? [15, 235, 39, 51, 50, 61, 51] : [15, 245, 39, 51, 50, 51, 51];
    //table content item width
    tableItems = [
      {
        style: { fontSize: 9 },
        table: {
          headerRows: 1,
          widths: widths_customer,
          body: tableContent,
        },
        layout: {
          hLineWidth: function () {
            return 0.1;
          },
          vLineWidth: function () {
            return 0.1;
          }
        }
      },
    ];

    //bank info
    let bank_info: any = [
      {
        text: [
          { text: "1. " },
          { text: "ពត៌មានធនាគារសម្រាប់ការទូទាត់ ", font: 'khmerFont' },
          { text: "/ Bank information for payment:" },
        ],
        margin: [0, -5, 0, 2],
        fontSize: 6,
      },
      {
        stack: [
          {
            columns: [
              {
                text: "ឈ្មោះគណនី",
                font: 'khmerFont',
                fontSize: 6,
                width: 60,
              },
              {
                text: "Beneficiary Name:",
                fontSize: 6,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.beneficiary_name : "",
                fontSize: 6,
                // width: 200,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: "លេខគណនី",
                font: 'khmerFont',
                fontSize: 6,
                width: 60,
              },
              {
                text: "Account Number:",
                fontSize: 6,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.acc_number : "",
                fontSize: 6,
                width: 150,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: [
                  {
                    text: "លេខ ",
                    font: 'khmerFont',
                  },
                  {
                    text: "SWIFT"
                  }
                ],
                fontSize: 6,
                width: 60,
              },
              {
                text: "Swift Code:",
                fontSize: 6,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.swift_code : "",
                fontSize: 6,
                width: 150,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: "ឈ្មោះធនាគារ",
                font: 'khmerFont',
                fontSize: 6,
                width: 60,
              },
              {
                text: "Beneficiary Bank Name:",
                fontSize: 6,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.bank_name : "",
                fontSize: 6,
                width: 150,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: "អាស័យដ្ឋានធនាគារ",
                font: 'khmerFont',
                fontSize: 6,
                width: 60,
              },
              {
                text: "Bank Address:",
                fontSize: 6,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.bank_address : "",
                fontSize: 6,
                width: 300,
              }
            ],
            alignment: 'justify',
          },
        ],
        margin: [15, 2],
        bold: true,
      },
      {
        text: "2. All transactions are subject to the Company's Standard Trading Conditions (copy is available upon request)," + '\n' +
          "which in certain circumstances limit or exempt the Company's liability.",
        margin: [0, 2],
        fontSize: 6
      },
    ];

    //signature
    const showSellerSignature =
      (
        billing.billingStatusID === this.billingStatusApproveID ||
        billing.billingStatusID === this.billingStatusCompleteID
      );

    const signature = this.buildTwoColumnSignature({
      billing,
      showSellerSignature,
      showStamp: true,
    });

    //push element to the contents
    content.push(invoiceHeader);
    content.push(tableBookingInfo)
    content.push([
      {
        text: '  ',
        fontSize: 6,
        margin: [0, 2],
      },
    ]);

    content.push(tableItems);

    if (billing.isBankAccount) {
      content.push(bank_info)
    }
    content.push([
      {
        text: '  ',
        fontSize: 6,
        margin: [0, 1, 0, 0],
      },
    ]);
    content.push(signature);

    //page layout
    var dd = {
      info: {
        title: billing.billingStatusID == this.billingStatusCompleteID ? fileName_completed : fileName,
        // title: billing.billingType.value + " " + billing.invoiceNumber,
        // author: 'john doe',
        // subject: 'subject of document',
        // keywords: 'keywords for document',
      },
      pageSize: 'A4',
      pageOrientation: 'portrait',
      pageMargins: [20, 20],
      content: content,
      images: this.imageVars,
      styles: {
        organizationNameKH: {
          fontSize: 16,
          bold: true,
          font: 'khmerFont',
        },
      },

      defaultStyle: {
        fontSize: 9,
        lineHeight: 1,
        color: '#000',
        font: 'Roboto',
      },
    };

    // download and print page
    if (billing.isDownload) {
      await this.simulatePdfGenerationExpense(dd, index);
      return this.completedDownloads;
    } else {
      pdfMake.createPdf(dd).print();
    }

  }

  //#region Reimbusement/Debursement(RE)
  async onPrintBillingReimbusement(billing: BillingModuleRequest, index: number) {
    let title = billing.billingType.value;
    let titleKh = billing.billingType.valueKh;
    // let titleKh = "ទម្រង់សំណងទូទាត់មកវិញ / បង្វិលសង";
    let baseUrl = window.location.origin;
    //font
    (<any>pdfMake).fonts = {
      khmerFont: {
        normal: baseUrl + '/assets/fonts/Hanuman-Regular.ttf',
        bold: baseUrl + '/assets/fonts/Hanuman-Bold.ttf',
      },
      khmerOSMuol: {
        normal: baseUrl + '/assets/fonts/KhmerOSmuol.ttf',
        bold: baseUrl + '/assets/fonts/KhmerOSmuol.ttf',
      },
      khmerMuol: {
        normal: baseUrl + '/assets/fonts/KhmerMuol.ttf',
        bold: baseUrl + '/assets/fonts/KhmerMuol.ttf',
      },
      khmerOSbattambang: {
        normal: baseUrl + '/assets/fonts/KhmerOSBattambang-Regular.ttf',
        bold: baseUrl + '/assets/fonts/KhmerOSBattambang-Bold.ttf',
      },
      Quicksand: {
        normal: baseUrl + '/assets/fonts/Quicksand-Regular.ttf',
        bold: baseUrl + '/assets/fonts/Quicksand-Bold.ttf',
      },
      Noto: {
        normal: baseUrl + '/assets/fonts/NotoSansSC-Regular.otf',
      },
      Roboto: {
        normal: baseUrl + '/assets/fonts/Roboto-Regular.ttf',
        bold: baseUrl + '/assets/fonts/Roboto-Bold.ttf',
        italics: baseUrl + '/assets/fonts/Roboto-Italic.ttf',
      },
    };

    let logo = billing.isLogo == true ? {
      image: this.logo,
      width: 100,
    } : {};

    let heading = billing.isHeader == true ? {
      text: [
        {
          text: this.nameKh,
          fontSize: 8,
          bold: true,
          font: 'khmerOSMuol',
          margin: [8, 0]
        },
        { text: '\n' },
        {
          text: this.nameEn,
          fontSize: 8,
          bold: true,
        },
        { text: '\n' },
        {
          text: [
            {
              text: [
                {
                  text: "លេខអត្តសញ្ញាណកម្ម អតប ",
                  font: 'khmerFont',
                  fontSize: 7,
                },
                {
                  text: "(VAT TIN) : " + this.vatNo,
                  fontSize: 7,
                }
              ],
            },
            { text: '\n' },
            {
              text: this.addressKh,
              font: 'khmerFont',
              fontSize: 7,
            }
          ],
          // fontSize: 5,
        },
      ],
      margin: [90, 0, 0, 0] // [left, top, right, bottom]

    } : {};

    let blank = "N/A"
    let containerList = billing.booking.container;
    let container = "";
    let containerSize = "";
    let qty = "";

    let quantityTotal = 0;
    let gwTotal = 0;
    let cbmTotal = 0;
    let qtyType = "";
    let gwType = "";
    let cbmType = "";
    let totalAmount = 0;

    // customer information
    let customerNameKh = billing.customerID ? billing.billingTo.nameKH ? billing.billingTo.nameKH : blank : billing.booking.customer.nameKH ? billing.booking.customer.nameKH : blank;
    let customerNameEn = billing.customerID ? billing.billingTo.name.toUpperCase() : billing.customerName ? billing.customerName.toUpperCase() : blank;
    let address = billing.customerID ? billing.billingTo.address1 ? billing.billingTo.address1 : blank : blank;
    let addressKh = billing.customerID ? billing.billingTo.address2 ? billing.billingTo.address2 : blank : blank;
    let vatNoCustomer = billing.customerID ? billing.billingTo.VATNo ? billing.billingTo.VATNo : blank : blank;
    let vatno = billing.vatNo ? billing.vatNo : vatNoCustomer;

    // booking information
    let billing_date = billing.billing_date != null ? this.datePip.formatdate(billing.billing_date, "dd-MMM-yy") : blank;
    let due_date = billing.due_date != null ? this.datePip.formatdate(billing.due_date, "dd-MMM-yy") : blank;
    let type = billing.booking.mode ? billing.booking.mode.value : blank;
    let mbl = billing.booking.mbl ? billing.booking.mbl : blank;
    let hbl = billing.booking.hbl ? billing.booking.hbl : blank;
    let bookingNumber = billing.booking.bookingNumber ? billing.booking.bookingNumber : blank;
    let commodity = billing.booking.commodity ? billing.booking.commodity : blank;
    let consignee = billing.booking.consignee ? billing.booking.consignee.name : blank;
    let shipper = billing.booking.shipperExporterSeller ? billing.booking.shipperExporterSeller.name : blank;
    let pol = billing.booking.pol ? billing.booking.pol.port.toUpperCase() : blank;
    let pod = billing.booking.pod ? billing.booking.pod.port.toUpperCase() : blank;
    let etaPOD = billing.booking.etaPOD ? this.datePip.formatdate(billing.booking.etaPOD, "dd-MMM-yy") : blank;
    let etdPOL = billing.booking.etdPOL ? this.datePip.formatdate(billing.booking.etdPOL, "dd-MMM-yy") : blank;
    let mode = billing.booking.mode != null ? billing.booking.mode.typeCode : "";
    let shippingMode = billing.booking.mode ? billing.booking.mode.value : "";
    let border = billing.booking.border ? billing.booking.border.value.toUpperCase() : blank;

    // remark information
    let remark = billing.exchangeRate_remark ? billing.exchangeRate_remark.toLocaleString('en-US') : "0.00";
    let total_remark = billing.total_remark ? billing.total_remark.toLocaleString('en-US') : "0.00";
    let balance_remark = billing.balance_remark ? billing.balance_remark.toLocaleString('en-US') : "0.00";
    let tax_paid_remark = billing.tax_paid_remark ? billing.tax_paid_remark.toLocaleString('en-US') : "0.00";
    let tax_due_balance_KHR = Number(Number(billing.total_remark) - (Number(billing.balance_remark) + Number(billing.tax_paid_remark)));
    let tax_due_balance_USD = billing.exchangeRate_remark ? (Number(tax_due_balance_KHR) / billing.exchangeRate_remark).toFixed(2) : "0.00";
    // check shipping mode
    this.checkMode = await this.onCheckShippingMode(shippingMode);

    //generate container, size, qty, qty type
    containerList.forEach(con => {
      quantityTotal += con.quantity;
      gwTotal += con.gw;
      cbmTotal += con.cbm;

      let conList = containerList.filter(cl => (cl.containerSize.toLowerCase() == con.containerSize.toLowerCase()) && con.isActive == 1);
      if (conList.length > 1) {
        for (let i = 1; i < conList.length; i++) {
          conList[i].isActive = 0;
        }
      }

      if (conList.length >= 1) {
        container += conList.length + "x" + con.containerSize + "/ ";
      }

    });

    //get first container info
    if (containerList.length > 0) {
      qtyType = containerList[0].quantityUnitType ? containerList[0].quantityUnitType.value : blank
      gwType = containerList[0].gwUnitType ? containerList[0].gwUnitType.value : blank
      cbmType = containerList[0].cbmUnitType ? containerList[0].cbmUnitType.value : blank
    }

    containerSize = container ? container.slice(0, -2) : blank;
    let containerNo = billing.container ? billing.container : blank;
    let cbm = mode == 1 ? "/ " + cbmTotal.toLocaleString('en-US') + " " + cbmType : "";
    qty = quantityTotal.toLocaleString('en-US') + " " + qtyType + "/ " + gwTotal.toLocaleString('en-US') + " " + gwType + cbm;
    // split container from text to array
    let containerNoArray = containerNo !== blank ? containerNo.split("/ ") : [];
    let chunkSize = Math.ceil(containerNoArray.length / 3);
    let firstArray = containerNoArray.slice(0, chunkSize);
    let secondArray = containerNoArray.slice(chunkSize, chunkSize * 2);
    let thirdArray = containerNoArray.slice(chunkSize * 2);
    let containerNo1 = "";
    let containerNo2 = "";
    let containerNo3 = "";
    firstArray.forEach(con => { containerNo1 += con + "\n" });
    secondArray.forEach(con => { containerNo2 += con + "\n" });
    thirdArray.forEach(con => { containerNo3 += con + "\n" });
    // billing information
    let revision = billing.numOfReject > 0 ? billing.numOfReject : 0;
    let invoiceNumber = billing.invoiceNumber ? billing.invoiceNumber : blank;
    // let user = billing.operation.firstName.toUpperCase();
    let userName = billing.operation.lastName.toUpperCase() + " " + billing.operation.firstName[0].toUpperCase() + billing.operation.firstName.substring(1).toLowerCase();
    let approveBy = billing.approveby ? billing.approveby.lastName.toUpperCase() + " " + billing.approveby.firstName[0].toUpperCase() + billing.approveby.firstName.substring(1).toLowerCase() : blank;
    // add mbl in file name
    let booking_number = billing.booking.bookingNumber ? billing.booking.bookingNumber : blank;
    let mblNo = mode == 2 && !this.checkMode ? " - " + booking_number : "";
    let fileName = invoiceNumber + " - " + customerNameEn + mblNo + " - " + billing.CKSNFile + " - " + userName;
    let fileName_completed = invoiceNumber + " - " + billing.CKSNFile + " - " + billing_date + " - " + userName + " - " + approveBy + " - " + customerNameEn;
    let signatureName = "sovannary_signature1";

    //main content
    let content: any = [];

    //content header
    let invoiceHeader: any = [
      //header and logo
      {
        alignment: 'justify',
        columns: [
          logo,
          heading
        ],
        margin: [0, -10, 0, 0],
      },

      //title
      {
        text: [
          { text: titleKh + '\n', font: 'khmerFont', fontSize: 9, margin: [0, 2] },
          { text: title, fontSize: 8, margin: [0, 2] },
        ],
        bold: true,
        alignment: "center",
        margin: [0, 12, 0, 12],
      },

      {
        columns: [
          // header left
          {
            stack: [
              {
                columns: [
                  {
                    text: "ឈ្មោះក្រុមហ៊ុន ឬអតិថិជន : ",
                    font: 'khmerFont',
                    fontSize: 7,
                    margin: [0, 3],
                    width: 100,
                  },
                  customerNameKh != blank ? {
                    text: customerNameKh,
                    bold: true,
                    font: 'khmerOSbattambang',
                    fontSize: 7,
                    width: 250,
                  } : { text: customerNameKh, fontSize: 6, margin: [0, 3], }
                ],
                alignment: 'justify',
              },

              {
                columns: [
                  {
                    text: "Customer : ",
                    width: 100,
                  },
                  {
                    text: customerNameEn,
                    fontSize: 6,
                    width: 250,
                  }
                ],
                alignment: 'justify',
              },

              {
                columns: [
                  {
                    text: "Address : ",
                    margin: [0, 2],
                    width: 100,
                  },
                  {
                    stack: [
                      addressKh != blank ? {
                        text: addressKh,
                        font: 'khmerFont',
                        fontSize: 7,
                      } : {},
                      address != blank ? {
                        text: address,
                        margin: [0, 1],
                        fontSize: 6,
                      } : {},

                      (addressKh == blank && address == blank) ? {
                        text: blank,
                        margin: [0, 1],
                        fontSize: 6,
                      } : {},
                    ],
                    margin: [0, 1],
                    width: 250,
                  },
                ],
                margin: [0, 1],
                alignment: 'justify',
              },

              {
                columns: [
                  {
                    text: [
                      { text: "លេខអត្តសញ្ញាណកម្មអតប ", font: 'khmerFont' },
                      { text: "(VAT TIN) : ", fontSize: 6 },
                    ],
                    margin: [0, 1],
                    width: 100,
                  },
                  {
                    text: vatno,
                    fontSize: 6,
                    margin: [0, 2],
                    width: 250,
                  }
                ],
                alignment: 'justify',
              },
            ],
            alignment: "left",
            width: 380,
          },

          // header right
          {
            stack: [
              revision > 0 ? {
                columns: [
                  {
                    stack: [
                      { text: "Revision : ", margin: [0, 2], },
                    ],
                    alignment: 'right'
                  },
                  { text: revision, margin: [0, 2], }
                ],
                margin: [0, 2],
                alignment: 'justify',
              } : {},

              {
                columns: [
                  {
                    stack: [
                      { text: "លេខវិក្កយបត្រ : ", font: 'khmerFont', },
                      { text: "Invoice No : ", margin: [0, 2], },
                    ],
                    alignment: 'right'
                  },
                  { text: invoiceNumber, margin: [0, 7], bold: true }
                ],
                margin: [0, 2],
                alignment: 'justify',
              },
              {
                columns: [
                  {
                    stack: [
                      { text: "កាលបរិច្ឆេទ : ", font: 'khmerFont', },
                      { text: "Date : ", margin: [0, 2], },
                    ],
                    alignment: 'right'
                  },
                  { text: billing_date, margin: [0, 7], }
                ],
                margin: [0, 2],
                alignment: 'justify',
              },
              {
                columns: [
                  {
                    stack: [
                      { text: "ថ្ងៃផុតកំណត់បង់ប្រាក់ : ", font: 'khmerFont', },
                      { text: "Due Date : ", margin: [0, 2], },
                    ],
                    alignment: 'right'
                  },
                  { text: due_date, margin: [0, 7], }
                ],
                margin: [0, 2],
                alignment: 'justify',
              },

              //Job Number
              billing.jobNumber ? {
                columns: [
                  { text: "Job Number : ", alignment: 'right' },
                  { text: billing.jobNumber, fontSize: 7, bold: true }
                ],
                margin: [0, 2],
                alignment: 'justify',
              } : {},

              billing.incNumber ?
                {
                  columns: [
                    { text: "Invoice Number : ", alignment: 'right' },
                    { text: billing.incNumber, fontSize: 7, bold: true }
                  ],
                  margin: [0, 2],
                  alignment: 'justify',
                } : {}

            ],
            width: 180,
          }
        ],
        fontSize: 7,
        columnGap: 15,
      },
    ];

    //Table items
    let tableBookingInfo;
    let tableItems;

    //Table content customer
    let tableContentCustomer: any = [];
    let bookInfo: any = [
      [
        {
          stack: [

            {
              columns: [
                { text: "POL : ", width: 40 },
                { text: pol },
              ],
              margin: [0, 1]
            },
            {
              columns: [
                { text: "POD : ", width: 40 },
                { text: pod },
              ],
              margin: [0, 1]
            },
          ],
          fontSize: 6,
        },
        {
          stack: [
            {
              columns: [
                { text: "ETD : ", width: 40 },
                { text: etdPOL },
              ],
              margin: [0, 1]
            },
            {
              columns: [
                { text: "ETA : ", width: 40 },
                { text: etaPOD },
              ],
              margin: [0, 1]
            },
          ],
          fontSize: 6,
        },
        {
          columns: [
            { text: mode == 1 ? "CNEE : " : "Shipper : ", width: 30 },
            { text: mode == 1 ? consignee : shipper },
          ],
          fontSize: 6,
          margin: [0, 1],
        }
      ],
      [
        {
          stack: [
            mode != 2 ? {
              columns: [
                { text: "BL# : ", width: 40 },
                { text: mbl },
              ],
              margin: [0, 1],
            } : {},
            mode == 2 && !this.checkMode ? {
              columns: [
                { text: "Booking No : ", width: 40 },
                { text: bookingNumber },
              ],
              margin: [0, 1],
            } : {},
            mode == 2 && this.checkMode ? {
              columns: [
                { text: "MBL : ", width: 40 },
                { text: mbl, font: 'khmerFont' },
              ],
              margin: [0, 1],
            } : {},
            mode == 2 && this.checkMode ? {
              columns: [
                { text: "HBL : ", width: 40 },
                { text: hbl, font: 'khmerFont' },
              ],
              margin: [0, 1],
            } : {},
          ],
          fontSize: 6,
        },
        {
          columns: [
            { text: "COMMODITY : ", width: 40 },
            { text: commodity, font: 'khmerFont' },
          ],
          fontSize: 6,
          margin: [0, 1],
        },
        {
          columns: [
            { text: "FILE : ", width: 30 },
            { text: billing.CKSNFile },
          ],
          fontSize: 6,
          margin: [0, 1],
        }
      ],
      [
        {
          stack: [
            {
              columns: [
                { text: "CTNR# : ", width: 40 },
                { text: containerSize }
              ]
            },
            containerNoArray.length <= 25 ? {
              columns: [
                { text: "", width: 40 },
                { text: containerNo1, with: '34%', lineHeight: 1.4, },
                { text: containerNo2, with: '33%', lineHeight: 1.4, },
                { text: containerNo3, with: '33%', lineHeight: 1.4, },
              ],
              margin: [0, 1],
            } : {
              columns: [
                { text: "", width: 40 },
                { text: containerNo }
              ],
              margin: [0, 1],
            }
          ],
          fontSize: 6
        },
        {
          columns: [
            { text: "Q'TY : ", width: 40 },
            { text: qty },
          ],
          fontSize: 6,
          margin: [0, 1],
        },
        {
          stack: [
            {
              columns: [
                { text: "TYPE : ", width: 30 },
                { text: type },
              ],
              margin: [0, 1],
            },
            mode != 2 || !this.checkMode ? {
              columns: [
                { text: "BORDER : ", width: 30 },
                { text: border },
              ],
              margin: [0, 1]
            } : {},
          ],
          fontSize: 6,
        },
      ],
    ];

    // push bookInfo to table customer
    if (bookInfo.length) {
      content = [];
      tableContentCustomer.push(...bookInfo);
    }

    //table content booking info
    tableBookingInfo = [
      {
        style: { fontSize: 9 },
        table: {
          headerRows: 1,
          widths: [190, 170, 175],
          body: tableContentCustomer,
        },
        layout: {
          hLineWidth: function () {
            return 0.1;
          },
          vLineWidth: function () {
            return 0.1;
          }
        }
      },
    ];

    //content body table header
    let tableHeader = [
      {
        text: [
          { text: "លរ" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "No", fontSize: 6, },
        ],
        alignment: 'center',
      },
      {
        text: [
          { text: "បណ្ណទូទាត់ជំនួស មុខទំនិញ និង សេវា ខាងក្រោម៖" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "Being disbursed for the below goods and services:", fontSize: 6, },
        ],
        alignment: 'center',
      },
      {
        text: [
          { text: "បរិមាណ" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "Quantity", fontSize: 6, },
        ],
        alignment: 'center',
      },
      {
        text: [
          { text: "តម្លៃឯកតា" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "Rate", fontSize: 6, },
        ],
        alignment: 'center',
      },
      {
        text: [
          { text: "តម្លៃសរុប" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "Amount", fontSize: 6, },
        ],
        alignment: 'center',
      },
    ];

    // remark amount
    let remarkAmount = [
      [
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
      ],
      [
        { text: "" },
        {
          text: "Remark:",
          bold: true,
          fontSize: 7,
          margin: [0, 1],
          decoration: 'underline',
        },
        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          text: "Exchange rate 1USD = " + remark + " Riel " + billing.remarkType,
          fontSize: 7,
          margin: [0, 1],
          italics: true,
        },
        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Total Import Customs Duty & Tax:",
              alignment: 'right',
              fontSize: 7,
              margin: [0, 1],
              width: 174,
            },
            {
              text: "KHR " + total_remark,
              alignment: 'right',
              fontSize: 7,
              margin: [0, 1],
              width: 114,
            },
          ],
          alignment: 'justify',
        },
        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Balance with customs' account (if any):",
              alignment: 'right',
              margin: [0, 1],
              fontSize: 7,
              width: 174,
            },
            {
              text: "KHR " + balance_remark,
              alignment: 'right',
              margin: [0, 1],
              fontSize: 7,
              width: 114,
            },
          ],
          alignment: 'justify',
        },

        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Customs duty & tax paid by Customer:",
              alignment: 'right',
              margin: [0, 1],
              fontSize: 7,
              width: 174,
            },
            {
              text: "KHR " + tax_paid_remark,
              alignment: 'right',
              margin: [0, 1],
              fontSize: 7,
              width: 114,
            },
          ],
          alignment: 'justify',
        },

        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Tax Due Balance in KHR:",
              alignment: 'right',
              margin: [0, 1],
              fontSize: 7,
              width: 174,
            },
            {
              text: [
                { text: "KHR " },
                { text: tax_due_balance_KHR ? tax_due_balance_KHR.toLocaleString('en-US') : "0.00" }
              ],
              alignment: 'right',
              bold: true,
              margin: [0, 1],
              fontSize: 7,
              width: 114,
            },
          ],
          alignment: 'justify',
        },

        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Tax Due Balance in USD:",
              alignment: 'right',
              margin: [0, 1],
              fontSize: 7,
              width: 174,
            },
            {
              text: "$ " + tax_due_balance_USD,
              alignment: 'right',
              bold: true,
              margin: [0, 1],
              fontSize: 7,
              width: 114,
            },
          ],
          alignment: 'justify',
        },

        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
      ],

    ];

    let tableContent: any = [];
    tableContent.push(tableHeader)
    let items: any = [];

    // Loop to display billing ite
    billing.rateService.forEach((value: any, index: any) => {
      let description = value.Description ? " (" + value.Description + ")" : "";
      //Calculate price
      let unitPrice = value.Cost ? this.decimalPipe.transform(value.Cost, '1.2-3') : '0.00';
      let totalPrice: any = value.Cost * value.quantity;
      totalAmount = totalAmount + (Number(value.Cost) * Number(value.quantity));

      items.push([
        {
          text: index + 1,
          margin: [0, 1],
          alignment: 'center',
          fontSize: 7,
        },
        {
          columns: [
            {
              text: value.ratesBilling.Kh_name,
              font: 'khmerFont',
              fontSize: 7,
              width: 130,
            },
            { text: "  " },
            {
              text: value.ratesBilling.En_name + description,
              fontSize: 6,
              width: 150,
              margin: [0, 2],
            },
          ],
        },
        {
          text: value.quantity.toLocaleString('en-US'),
          margin: [0, 1],
          alignment: 'center',
          fontSize: 7,
        },
        {
          columns: [
            {
              text: "$",
              alignment: 'left',
              margin: [0, 1],
              fontSize: 7,
              width: 5,
            },
            {
              text: unitPrice,
              alignment: 'right',
              margin: [0, 1],
              fontSize: 7,
              width: 80,
            },
          ],
          alignment: 'justify',
        },
        {
          columns: [
            {
              text: "$",
              alignment: 'left',
              margin: [0, 1],
              fontSize: 7,
              with: 5
            },
            {
              text: totalPrice ? this.decimalPipe.transform(totalPrice, '1.2-2') : '0.00',
              alignment: 'right',
              margin: [0, 1],
              fontSize: 7,
              width: 80,
            },
          ],
          alignment: 'justify',
        },
      ])
    });

    //footer
    let itemfooter: any = [
      [
        {
          text: userName,
          border: [false, false, false, false],
          fontSize: 6,
          colSpan: 2,
          margin: [-5, 1],
        },
        { text: "", border: [false, false, false, false] },
        {
          text: [
            {
              text: "សរុបរួមជាដុល្លា ",
              font: 'khmerFont',
            },
            {
              text: "/Grand Total (USD)",
            }
          ],
          fontSize: 7,
          alignment: 'right',
          border: [false, false, false, false],
          bold: true,
          colSpan: 2
        },
        { text: "", border: [false, false, false, false] },
        {
          columns: [
            {
              text: "$",
              alignment: "left",
              fontSize: 7,
              width: 5,
              margin: [0, 1],
            },
            {
              text: totalAmount ? this.decimalPipe.transform(totalAmount, '1.2-2') : '0.00',
              alignment: "right",
              fontSize: 7,
              width: 80,
              margin: [0, 1],
            },
          ],
          alignment: 'justify',
          bold: true,
        },
      ],
      [
        { text: "", border: [false, false, false, false] },
        {
          text: "",
          border: [false, false, false, false] //left top  right bottom 
        },
        // Customer Depoit
        {
          text: [
            { text: "បុរេប្រទានពីអតិថិជន ", font: 'khmerFont' },
            { text: "/Customer Advance (USD)" }
          ],
          alignment: 'right',
          fontSize: 7,
          border: [false, false, false, false],
          bold: true,
          colSpan: 2
        },
        { text: "", border: [false, false, false, false] },
        {
          columns: [
            {
              text: "$",
              alignment: "left",
              fontSize: 7,
              width: 5,
              margin: [0, 1],
            },
            {
              text: billing.deposit ? this.decimalPipe.transform(billing.deposit, '1.2-2') : '0.00',
              alignment: "right",
              fontSize: 7,
              width: 80,
              margin: [0, 1],
            },
          ],
          alignment: 'justify',
          bold: true,
        },
      ],
      [
        { text: "", border: [false, false, false, false] },
        { text: "", border: [false, false, false, false] }, //left top  right bottom
        {
          text: [
            { text: "សមតុល្យសំណងជាដុល្លា ", font: 'khmerFont' },
            { text: "/Due Balance (USD)" }
          ],
          alignment: 'right',
          fontSize: 7,
          border: [false, false, false, false],
          bold: true,
          colSpan: 2
        },
        { text: "", border: [false, false, false, false] },
        //total Grand
        {
          columns: [
            {
              text: "$",
              alignment: "left",
              fontSize: 7,
              width: 5,
              margin: [0, 1],
            },
            {
              text: totalAmount - billing.deposit ? this.decimalPipe.transform((totalAmount - billing.deposit), '1.2-2') : '0.00',
              alignment: "right",
              fontSize: 7,
              width: 80,
              margin: [0, 1],
            },
          ],
          alignment: 'justify',
          bold: true,
        },
      ],
    ]

    if (items.length) {
      content = [];
      tableContent.push(...items);

      if (billing.isRemark) {
        tableContent.push(...remarkAmount);
      }
    }

    if (itemfooter.length) {
      content = [];
      tableContent.push(...itemfooter)
    }

    //table width content item
    tableItems = [
      {
        style: { fontSize: 9 },
        table: {
          headerRows: 1,
          widths: [15, 287, 50, 83, 84],
          body: tableContent,
        },
        layout: {
          hLineWidth: function () {
            return 0.1;
          },
          vLineWidth: function () {
            return 0.1;
          }
        }
      },
    ];

    let not_for_declaration: any = [
      {
        stack: [
          {
            image: "not_for_declaration",
            width: 200,
            margin: [90, -50, 0, 0],
          }
        ]
      }
    ];

    //bank info
    let bank_info: any = [
      {
        stack: [
          {
            text: [
              { text: "1. " },
              { text: "ពត៌មានធនាគារសម្រាប់ការទូទាត់ ", font: 'khmerFont' },
              { text: "/ Bank information for payment:" },
            ],
            margin: [0, 2],
            fontSize: 7,
          },
        ]
      },
      {
        stack: [
          {
            columns: [
              {
                text: "ឈ្មោះគណនី",
                font: 'khmerFont',
                fontSize: 7,
                width: 60,
              },
              {
                text: "Beneficiary Name:",
                fontSize: 7,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.beneficiary_name : "",
                fontSize: 7,
                // width: 200,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: "លេខគណនី",
                font: 'khmerFont',
                fontSize: 7,
                width: 60,
              },
              {
                text: "Account Number:",
                fontSize: 7,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.acc_number : "",
                fontSize: 7,
                width: 150,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: [
                  {
                    text: "លេខ ",
                    font: 'khmerFont',
                  },
                  {
                    text: "SWIFT"
                  }
                ],
                fontSize: 7,
                width: 60,
              },
              {
                text: "Swift Code:",
                fontSize: 7,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.swift_code : "",
                fontSize: 7,
                width: 150,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: "ឈ្មោះធនាគារ",
                font: 'khmerFont',
                fontSize: 7,
                width: 60,
              },
              {
                text: "Beneficiary Bank Name:",
                fontSize: 7,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.bank_name : "",
                fontSize: 7,
                width: 150,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: "អាស័យដ្ឋានធនាគារ",
                font: 'khmerFont',
                fontSize: 7,
                width: 60,
              },
              {
                text: "Bank Address:",
                fontSize: 7,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.bank_address : "",
                fontSize: 7,
                width: 300,
              }
            ],
            alignment: 'justify',
          },
        ],
        margin: [15, 2],
        bold: true,
      },
      {
        text: "2. All transactions are subject to the Company's Standard Trading Conditions (copy is available upon request)," + '\n' +
          "which in certain circumstances limit or exempt the Company's liability.",
        margin: [0, 2],
        fontSize: 7
      },
    ];

    //signature
    const showSellerSignature =
      (
        billing.billingStatusID === this.billingStatusApproveID ||
        billing.billingStatusID === this.billingStatusCompleteID
      );

    const signature = this.buildTwoColumnSignature({
      billing,
      showSellerSignature,
      showStamp: true,
    });

    //push element to the contents
    content.push(invoiceHeader);

    // push table Booking Info
    content.push(tableBookingInfo)

    content.push([
      {
        text: '  ',
        fontSize: 6,
        margin: [0, 1, 0, 0],
      },
    ]);

    content.push(tableItems);

    content.push([
      {
        text: '  ',
        fontSize: 6,
        margin: [0, 1, 0, 0],
      },
    ]);

    if (billing.isNotDeclaration) {
      content.push(not_for_declaration);
    }

    if (billing.isBankAccount) {
      content.push(bank_info)
    }

    content.push([
      {
        text: '  ',
        fontSize: 6,
        margin: [0, 1, 0, 0],
      },
    ]);
    content.push(signature)

    //print page layout
    var dd = {
      info: {
        title: billing.billingStatusID == this.billingStatusCompleteID ? fileName_completed : fileName,
        // author: 'john doe',
        // subject: 'subject of document',
        // keywords: 'keywords for document',
      },
      pageSize: 'A4',
      pageOrientation: 'portrait',
      pageMargins: [20, 30],
      content: content,
      images: this.imageVars,
      styles: {
        organizationNameKH: {
          fontSize: 16,
          bold: true,
          font: 'khmerFont',
        },
      },

      defaultStyle: {
        fontSize: 9,
        lineHeight: 1,
        color: '#000',
        font: 'Roboto',
      },
    };

    // download and print page
    if (billing.isDownload) {
      await this.simulatePdfGenerationExpense(dd, index);
      return this.completedDownloads;

    } else {
      pdfMake.createPdf(dd).print();
    }
  }

  //#region Credit Note Tax(CN)
  async onPrintBillingCreditnotetax(billing: BillingModuleRequest, index: number) {
    let title = billing.billingType.value;
    let baseUrl = window.location.origin;
    //font
    (<any>pdfMake).fonts = {
      khmerFont: {
        normal: baseUrl + '/assets/fonts/Hanuman-Regular.ttf',
        bold: baseUrl + '/assets/fonts/Hanuman-Bold.ttf',
      },
      khmerOSMuol: {
        normal: baseUrl + '/assets/fonts/KhmerOSmuol.ttf',
        bold: baseUrl + '/assets/fonts/KhmerOSmuol.ttf',
      },
      khmerMuol: {
        normal: baseUrl + '/assets/fonts/KhmerMuol.ttf',
        bold: baseUrl + '/assets/fonts/KhmerMuol.ttf',
      },
      khmerOSbattambang: {
        normal: baseUrl + '/assets/fonts/KhmerOSBattambang-Regular.ttf',
        bold: baseUrl + '/assets/fonts/KhmerOSBattambang-Bold.ttf',
      },
      Quicksand: {
        normal: baseUrl + '/assets/fonts/Quicksand-Regular.ttf',
        bold: baseUrl + '/assets/fonts/Quicksand-Bold.ttf',
      },
      Noto: {
        normal: baseUrl + '/assets/fonts/NotoSansSC-Regular.otf',
      },
      Roboto: {
        normal: baseUrl + '/assets/fonts/Roboto-Regular.ttf',
        bold: baseUrl + '/assets/fonts/Roboto-Bold.ttf',
        italics: baseUrl + '/assets/fonts/Roboto-Italic.ttf',
      },
    };

    let logo = billing.isLogo == true ? {
      image: this.logo,
      width: 100,
    } : {};

    let heading = billing.isHeader == true ? {
      text: [
        {
          text: this.nameKh,
          fontSize: 8,
          bold: true,
          font: 'khmerOSMuol',
          margin: [8, 0]
        },
        { text: '\n' },
        {
          text: this.nameEn,
          fontSize: 8,
          bold: true,
        },
        { text: '\n' },
        {
          text: [
            {
              text: [
                {
                  text: "លេខអត្តសញ្ញាណកម្ម អតប ",
                  font: 'khmerFont',
                  fontSize: 7,
                },
                {
                  text: "(VAT TIN) : " + this.vatNo,
                  fontSize: 7,
                }
              ],
            },
            { text: '\n' },
            {
              text: this.addressKh,
              font: 'khmerFont',
              fontSize: 7,
            }
          ],
          // fontSize: 5,
        },
      ],
      margin: [90, 0, 0, 0], // [left, top, right, bottom]

    } : {};

    let jobNumber = billing.jobNumber ?
      {
        columns: [
          { text: "Job Number : ", alignment: 'right' },
          { text: billing.jobNumber, fontSize: 7, bold: true }
        ],
        alignment: 'justify',
        margin: [0, 2],
      } : {};

    let incNumber = billing.incNumber ?
      {
        columns: [
          { text: "Invoice Number : ", alignment: 'right' },
          { text: billing.incNumber, fontSize: 7, bold: true }
        ],
        alignment: 'justify',
        margin: [0, 2],
      } : {};

    let blank = "N/A"
    let containerList = billing.booking.container;
    let container = "";
    let containerSize = "";
    let qty = "";

    let quantityTotal = 0;
    let gwTotal = 0;
    let cbmTotal = 0;
    let qtyType = "";
    let gwType = "";
    let cbmType = "";
    let totalAmount = 0;
    let totalVat = 0;
    let totalGrand = 0;

    // customer information
    let customerNameKh = billing.customerID ? billing.billingTo.nameKH ? billing.billingTo.nameKH : blank : billing.booking.customer.nameKH ? billing.booking.customer.nameKH : blank;
    let customerNameEn = billing.customerID ? billing.billingTo.name.toUpperCase() : billing.customerName ? billing.customerName.toUpperCase() : blank;
    let address = billing.customerID ? billing.billingTo.address1 ? billing.billingTo.address1 : blank : blank;
    let addressKh = billing.customerID ? billing.billingTo.address2 ? billing.billingTo.address2 : blank : blank;
    let vatNoCustomer = billing.customerID ? billing.billingTo.VATNo ? billing.billingTo.VATNo : blank : blank;
    let vatno = billing.vatNo ? billing.vatNo : vatNoCustomer;

    // booking information
    let billing_date = billing.billing_date != null ? this.datePip.formatdate(billing.billing_date, "dd-MMM-yy") : blank;
    let due_date = billing.due_date != null ? this.datePip.formatdate(billing.due_date, "dd-MMM-yy") : blank;
    let type = billing.booking.mode ? billing.booking.mode.value : blank;
    let mbl = billing.booking.mbl ? billing.booking.mbl : blank;
    let hbl = billing.booking.hbl ? billing.booking.hbl : blank;
    let bookingNumber = billing.booking.bookingNumber ? billing.booking.bookingNumber : blank;
    let commodity = billing.booking.commodity ? billing.booking.commodity : blank;
    let consignee = billing.booking.consignee ? billing.booking.consignee.name : blank;
    let shipper = billing.booking.shipperExporterSeller ? billing.booking.shipperExporterSeller.name : blank;
    let pol = billing.booking.pol ? billing.booking.pol.port.toUpperCase() : blank;
    let pod = billing.booking.pod ? billing.booking.pod.port.toUpperCase() : blank;
    let etaPOD = billing.booking.etaPOD ? this.datePip.formatdate(billing.booking.etaPOD, "dd-MMM-yy") : blank;
    let etdPOL = billing.booking.etdPOL ? this.datePip.formatdate(billing.booking.etdPOL, "dd-MMM-yy") : blank;
    let mode = billing.booking.mode != null ? billing.booking.mode.typeCode : "";
    let shippingMode = billing.booking.mode ? billing.booking.mode.value : "";
    let border = billing.booking.border ? billing.booking.border.value.toUpperCase() : blank;

    // billing remark information
    let remark = billing.exchangeRate_remark ? billing.exchangeRate_remark.toLocaleString('en-US') : "0.00";
    let total_remark = billing.total_remark ? billing.total_remark.toLocaleString('en-US') : "0.00";
    let balance_remark = billing.balance_remark ? billing.balance_remark.toLocaleString('en-US') : "0.00";
    let tax_paid_remark = billing.tax_paid_remark ? billing.tax_paid_remark.toLocaleString('en-US') : "0.00";
    let tax_due_balance_KHR = Number(Number(billing.total_remark) - (Number(billing.balance_remark) + Number(billing.tax_paid_remark)));
    let tax_due_balance_USD = billing.exchangeRate_remark ? (Number(tax_due_balance_KHR) / billing.exchangeRate_remark).toFixed(2) : "0.00";
    // check shipping mode
    this.checkMode = await this.onCheckShippingMode(shippingMode);

    //generate container, size, qty, qty type
    containerList.forEach(con => {
      quantityTotal += con.quantity;
      gwTotal += con.gw;
      cbmTotal += con.cbm;

      let conList = containerList.filter(cl => (cl.containerSize.toLowerCase() == con.containerSize.toLowerCase()) && con.isActive == 1);
      if (conList.length > 1) {
        for (let i = 1; i < conList.length; i++) {
          conList[i].isActive = 0;
        }
      }

      if (conList.length >= 1) {
        container += conList.length + "x" + con.containerSize + "/ ";
      }

    });

    //get first container info
    if (containerList.length > 0) {
      qtyType = containerList[0].quantityUnitType ? containerList[0].quantityUnitType.value : blank
      gwType = containerList[0].gwUnitType ? containerList[0].gwUnitType.value : blank
      cbmType = containerList[0].cbmUnitType ? containerList[0].cbmUnitType.value : blank
    }

    containerSize = container ? container.slice(0, -2) : blank;
    let containerNo = billing.container ? billing.container : blank;
    let cbm = mode == 1 ? "/ " + cbmTotal.toLocaleString('en-US') + " " + cbmType : "";
    qty = quantityTotal.toLocaleString('en-US') + " " + qtyType + "/ " + gwTotal.toLocaleString('en-US') + " " + gwType + cbm;

    // split container from text to array
    let containerNoArray = containerNo !== blank ? containerNo.split("/ ") : [];
    let chunkSize = Math.ceil(containerNoArray.length / 3);
    let firstArray = containerNoArray.slice(0, chunkSize);
    let secondArray = containerNoArray.slice(chunkSize, chunkSize * 2);
    let thirdArray = containerNoArray.slice(chunkSize * 2);
    let containerNo1 = "";
    let containerNo2 = "";
    let containerNo3 = "";
    firstArray.forEach(con => { containerNo1 += con + "\n" });
    secondArray.forEach(con => { containerNo2 += con + "\n" });
    thirdArray.forEach(con => { containerNo3 += con + "\n" });
    // billing information
    let revision = billing.numOfReject > 0 ? billing.numOfReject : 0;
    let invoiceNumber = billing.invoiceNumber ? billing.invoiceNumber : blank;
    // let user = billing.operation.firstName.toUpperCase();
    let userName = billing.operation.lastName.toUpperCase() + " " + billing.operation.firstName[0].toUpperCase() + billing.operation.firstName.substring(1).toLowerCase();
    let approveBy = billing.approveby ? billing.approveby.lastName.toUpperCase() + " " + billing.approveby.firstName[0].toUpperCase() + billing.approveby.firstName.substring(1).toLowerCase() : blank;
    // add mbl in file name
    let booking_number = billing.booking.bookingNumber ? billing.booking.bookingNumber : blank;
    let mblNo = mode == 2 && !this.checkMode ? " - " + booking_number : "";
    let fileName = invoiceNumber + " - " + customerNameEn + mblNo + " - " + billing.CKSNFile + " - " + userName;
    let fileName_completed = invoiceNumber + " - " + billing.CKSNFile + " - " + billing_date + " - " + userName + " - " + approveBy + " - " + customerNameEn;
    let signatureName = "sovannary_signature1";

    //main content
    let content: any = [];

    //content header
    let invoiceHeader: any = [
      //header and logo
      {
        alignment: 'justify',
        columns: [
          logo,
          heading
        ],
        margin: [0, -10, 0, 0],
      },

      //title
      {
        text: title, fontSize: 10,
        bold: true,
        alignment: "center",
        margin: [0, 15, 0, 12],
      },

      {
        columns: [
          {
            stack: [
              {
                columns: [
                  {
                    text: "ឈ្មោះក្រុមហ៊ុន ឬអតិថិជន : ",
                    font: 'khmerFont',
                    fontSize: 7,
                    margin: [0, 3],
                    width: 100,
                  },
                  customerNameKh != blank ? {
                    text: customerNameKh,
                    bold: true,
                    font: 'khmerOSbattambang',
                    fontSize: 7,
                    width: 250,
                  } : { text: customerNameKh, fontSize: 6, margin: [0, 3], }
                ],
                alignment: 'justify',
              },

              {
                columns: [
                  {
                    text: "Customer : ",
                    width: 100,
                  },
                  {
                    text: customerNameEn,
                    fontSize: 6,
                    width: 250,
                  }
                ],
                alignment: 'justify',
              },

              {
                columns: [
                  {
                    text: "Address : ",
                    margin: [0, 2],
                    width: 100,
                  },
                  {
                    stack: [
                      addressKh != blank ? {
                        text: addressKh,
                        font: 'khmerFont',
                        fontSize: 7,
                      } : {},
                      address != blank ? {
                        text: address,
                        margin: [0, 1],
                        fontSize: 6,
                      } : {},

                      (addressKh == blank && address == blank) ? {
                        text: blank,
                        margin: [0, 1],
                        fontSize: 6,
                      } : {},
                    ],
                    margin: [0, 1],
                    width: 250,
                  },
                ],
                margin: [0, 1],
                alignment: 'justify',
              },

              {
                columns: [
                  {
                    text: [
                      { text: "លេខអត្តសញ្ញាណកម្មអតប ", font: 'khmerFont' },
                      { text: "(VAT TIN) : ", fontSize: 6 },
                    ],
                    margin: [0, 1],
                    width: 100,
                  },
                  {
                    text: vatno,
                    fontSize: 6,
                    margin: [0, 2],
                    width: 250,
                  }
                ],
                alignment: 'justify',
              },
            ],
            alignment: "left",
            width: 380,
          },

          {
            stack: [
              revision > 0 ? {
                columns: [
                  {
                    stack: [
                      { text: "Revision : ", margin: [0, 2], },
                    ],
                    alignment: 'right'
                  },
                  { text: revision, margin: [0, 2], }
                ],
                margin: [0, 2],
                alignment: 'justify',
              } : {},
              {
                columns: [
                  {
                    stack: [
                      { text: "លេខវិក្កយបត្រ : ", font: 'khmerFont', },
                      { text: "Invoice No : ", margin: [0, 2], },
                    ],
                    alignment: 'right'
                  },
                  { text: invoiceNumber, margin: [0, 7], bold: true }
                ],
                margin: [0, 2],
                alignment: 'justify',
              },
              {
                columns: [
                  {
                    stack: [
                      { text: "កាលបរិច្ឆេទ : ", font: 'khmerFont', },
                      { text: "Date : ", margin: [0, 2], },
                    ],
                    alignment: 'right'
                  },
                  { text: billing_date, margin: [0, 7], }
                ],
                margin: [0, 2],
                alignment: 'justify',
              },
              {
                columns: [
                  {
                    stack: [
                      { text: "ថ្ងៃផុតកំណត់បង់ប្រាក់ : ", font: 'khmerFont', },
                      { text: "Due Date : ", margin: [0, 2], },
                    ],
                    alignment: 'right'
                  },
                  { text: due_date, margin: [0, 7], }
                ],
                margin: [0, 2],
                alignment: 'justify',
              },
              {
                columns: [
                  jobNumber,
                ],
              },
              {
                columns: [
                  incNumber
                ],
              }
            ],
            width: 180,
          },
        ],
        fontSize: 7,
        columnGap: 15,
      },
    ];

    //Table items
    let tableBookingInfo;
    let tableItems;

    //Table content customer
    let tableContentCustomer: any = [];
    let bookInfo: any = [
      [
        {
          stack: [
            {
              columns: [
                { text: "POL : ", width: 40 },
                { text: pol },
              ],
              margin: [0, 1]
            },
            {
              columns: [
                { text: "POD : ", width: 40 },
                { text: pod },
              ],
              margin: [0, 1]
            },
          ],
          fontSize: 6,
        },
        {
          stack: [
            {
              columns: [
                { text: "ETD : ", width: 40 },
                { text: etdPOL },
              ],
              margin: [0, 1]
            },
            {
              columns: [
                { text: "ETA : ", width: 40 },
                { text: etaPOD },
              ],
              margin: [0, 1]
            },
          ],
          fontSize: 6,
        },
        {
          columns: [
            { text: mode == 1 ? "CNEE : " : "Shipper : ", width: 30 },
            { text: mode == 1 ? consignee : shipper },
          ],
          fontSize: 6,
          margin: [0, 1],
        }
      ],
      [
        {
          stack: [
            mode != 2 ? {
              columns: [
                { text: "BL# : ", width: 40 },
                { text: mbl },
              ],
              margin: [0, 1],
            } : {},
            mode == 2 && !this.checkMode ? {
              columns: [
                { text: "Booking No : ", width: 40 },
                { text: bookingNumber },
              ],
              margin: [0, 1],
            } : {},
            mode == 2 && this.checkMode ? {
              columns: [
                { text: "MBL : ", width: 40 },
                { text: mbl, font: 'khmerFont' },
              ],
              margin: [0, 1],
            } : {},
            mode == 2 && this.checkMode ? {
              columns: [
                { text: "HBL : ", width: 40 },
                { text: hbl, font: 'khmerFont' },
              ],
              margin: [0, 1],
            } : {},
          ],
          fontSize: 6,
        },
        {
          columns: [
            { text: "COMMODITY : ", width: 40 },
            { text: commodity, font: 'khmerFont' },
          ],
          fontSize: 6,
          margin: [0, 1],
        },
        {
          columns: [
            { text: "FILE : ", width: 30 },
            { text: billing.CKSNFile },
          ],
          fontSize: 6,
          margin: [0, 1],
        }
      ],
      [
        {
          stack: [
            {
              columns: [
                { text: "CTNR# : ", width: 40 },
                { text: containerSize }
              ]
            },
            containerNoArray.length <= 25 ? {
              columns: [
                { text: "", width: 40 },
                { text: containerNo1, with: '34%', lineHeight: 1.4 },
                { text: containerNo2, with: '33%', lineHeight: 1.4 },
                { text: containerNo3, with: '33%', lineHeight: 1.4 },
              ],
              margin: [0, 1],
            } : {
              columns: [
                { text: "", width: 40 },
                { text: containerNo }
              ],
              margin: [0, 1],
            }
          ],
          fontSize: 6
        },
        {
          columns: [
            { text: "Q'TY : ", width: 40 },
            { text: qty },
          ],
          fontSize: 6,
          margin: [0, 1],
        },
        {
          stack: [
            {
              columns: [
                { text: "TYPE : ", width: 30 },
                { text: type },
              ],
              margin: [0, 1],
            },
            mode != 2 || !this.checkMode ? {
              columns: [
                { text: "BORDER : ", width: 30 },
                { text: border },
              ],
              margin: [0, 1]
            } : {},
          ],
          fontSize: 6,
        },
      ],
    ];

    if (bookInfo.length) {
      content = [];
      tableContentCustomer.push(...bookInfo);
    }

    tableBookingInfo = [
      {
        style: { fontSize: 9 },
        table: {
          headerRows: 1,
          widths: [190, 162, 184],
          // widths: [178, 174, 184],
          body: tableContentCustomer,
        },
        layout: {
          hLineWidth: function () {
            return 0.1;
          },
          vLineWidth: function () {
            return 0.1;
          }
        }
      },
    ];

    //content body table header
    let tableHeader = [
      {
        text: [
          { text: "លរ" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "No", fontSize: 6, },
        ],
        alignment: 'center',
        bold: true,
      },
      {
        text: [
          { text: "បរិយាយមុខទំនិញ និង សេវា" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "Description", fontSize: 6, },
        ],
        alignment: 'center',
        bold: true,
      },
      {
        text: [
          { text: "បរិមាណ" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "Quantity", fontSize: 6, },
        ],
        alignment: 'center',
        bold: true,
      },
      {
        text: [
          { text: "តម្លៃឯកតា" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "Rate", fontSize: 6, },
        ],
        alignment: 'center',
        bold: true,
      },
      {
        text: [
          { text: "តម្លៃសរុប" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "Amount", fontSize: 6, },
        ],
        alignment: 'center',
        bold: true,
      },
      {
        text: [
          { text: "អាករបន្ថែម" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: billing.vat + "%", fontSize: 6, },
        ],
        alignment: 'center',
        bold: true,
      },
      {
        text: [
          { text: "សរុប" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "Total", fontSize: 6, },
        ],
        alignment: 'center',
        bold: true,
      },
    ];

    // blank cell
    let blank_cell = [
      { text: "", margin: [0, 5], },
      { text: "", margin: [0, 5], },
      { text: "", margin: [0, 5], },
      { text: "", margin: [0, 5], },
      { text: "", margin: [0, 5], },
      { text: "", margin: [0, 5], },
      { text: "", margin: [0, 5], },
    ]

    // reference invoice
    let reference = [
      [
        { text: "" },
        {
          text: billing.reference,
          fontSize: 6,
          bold: true,
          margin: [0, 2],
        },
        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
      ],
    ];

    // remark amount
    let remarkAmount = [
      [
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
      ],
      [
        { text: "" },
        {
          text: "Remark:",
          bold: true,
          fontSize: 6,
          margin: [0, 1],
          decoration: 'underline',
        },
        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          text: "Exchange rate 1USD = " + remark + " Riel " + billing.remarkType,
          fontSize: 6,
          margin: [0, 1],
          italics: true,
        },
        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Total Import Custom Duty & Tax:",
              alignment: 'right',
              fontSize: 6,
              margin: [0, 1],
              width: 150,
            },
            {
              text: "KHR " + total_remark,
              alignment: 'right',
              fontSize: 6,
              margin: [0, 1],
              width: 80,
            },
          ],
          alignment: 'justify',
        },
        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Balance with customs' account (if any):",
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 150,
            },
            {
              text: "KHR " + balance_remark,
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 80,
            },
          ],
          alignment: 'justify',
        },

        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Custom duty & tax paid by Customer:",
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 150,
            },
            {
              text: "KHR " + tax_paid_remark,
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 80,
            },
          ],
          alignment: 'justify',
        },

        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Tax Due Balance in KHR:",
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 150,
            },
            {
              text: [
                { text: "KHR " },
                { text: tax_due_balance_KHR ? tax_due_balance_KHR.toLocaleString('en-US') : "0.00" }
              ],
              alignment: 'right',
              bold: true,
              margin: [0, 1],
              fontSize: 6,
              width: 80,
            },
          ],
          alignment: 'justify',
        },

        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Tax Due Balance in USD:",
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 150,
            },
            {
              text: "$ " + tax_due_balance_USD,
              alignment: 'right',
              bold: true,
              margin: [0, 1],
              fontSize: 6,
              width: 80,
            },
          ],
          alignment: 'justify',
        },

        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
        { text: "" },
      ],
      [
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
      ],

    ];

    let tableContent: any = [];
    tableContent.push(tableHeader);
    let items: any = [];

    //Loop to display billing item
    billing.rateService.forEach((value: any, index: any) => {
      let description = value.Description ? " (" + value.Description + ")" : "";
      //Calculate price
      let unitPrice = value.Cost ? this.decimalPipe.transform(value.Cost, '1.2-3') : '0.00';
      let totalPrice: any = Number(value.Cost) * Number(value.quantity);
      //tota amount
      totalAmount = totalAmount + (Number(value.Cost) * Number(value.quantity))
      // let totalVatItemNum = (Number(value.Cost) * Number(value.quantity)) * Number(billing.vat) / 100
      //total VAT
      totalVat = totalVat + Number(value.vatAmount)
      let total: any = Number(totalPrice) + Number(value.vatAmount);
      //total Grand
      totalGrand = Number(totalGrand) + Number(total)

      items.push([
        {
          text: index + 1,
          margin: [0, 1],
          alignment: 'center',
          fontSize: 6,
        },
        {
          columns: [
            {
              text: value.ratesBilling.Kh_name,
              font: 'khmerFont',
              fontSize: 7,
              width: 120,
            },
            { text: "  " },
            {
              text: value.ratesBilling.En_name + description,
              fontSize: 6,
              width: 120,
              margin: [0, 2],
            },
          ],
        },

        {
          text: value.quantity.toLocaleString('en-US'),
          margin: [0, 1],
          alignment: 'center',
          fontSize: 6,
        },
        {
          columns: [
            {
              text: "$",
              alignment: 'left',
              margin: [0, 1],
              fontSize: 6,
              width: 5,
            },
            {
              text: unitPrice,
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 52,
            },
          ],
          alignment: 'justify',
        },
        {
          columns: [
            {
              text: "$",
              alignment: 'left',
              margin: [0, 1],
              fontSize: 6,
              width: 5,
            },
            {
              text: totalPrice ? this.decimalPipe.transform(totalPrice, '1.2-2') : '0.00',
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 52,
            },
          ],
          alignment: 'justify',
        },
        {
          columns: [
            {
              text: "$",
              alignment: 'left',
              margin: [0, 1],
              fontSize: 6,
              with: 5
            },
            {
              text: value.vatAmount ? this.decimalPipe.transform(value.vatAmount, '1.2-2') : '-',
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 52,
            },
          ],
          alignment: 'justify',
        },
        {
          columns: [
            {
              text: "$",
              alignment: 'left',
              margin: [0, 1],
              fontSize: 6,
              width: 5,
            },
            {
              text: total ? this.decimalPipe.transform(total, '1.2-2') : '0.00',
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 52,
            },
          ],
          alignment: 'justify',
        },
      ])
    });

    //footer
    let itemfooter: any = [
      [
        {
          text: userName,
          border: [false, false, false, false],
          fontSize: 6,
          colSpan: 2,
          margin: [-5, 1],
        },
        { text: "", border: [false, false, false, false] },
        {
          text: [
            {
              text: "សរុបរួម ",
              font: 'khmerFont',
            },
            {
              text: "Grand Total (USD)",
            }
          ],
          fontSize: 6,
          alignment: 'right',
          border: [false, false, false, false],
          bold: true,
          colSpan: 2
        },
        { text: "", border: [false, false, false, false] },

        //total amount
        {
          columns: [
            {
              text: "$",
              margin: [0, 1],
              alignment: "left",
              fontSize: 6,
              width: 5,
            },
            {
              text: totalAmount ? this.decimalPipe.transform(totalAmount, '1.2-2') : '0.00',
              margin: [0, 1],
              alignment: "right",
              fontSize: 6,
              width: 52,
            },
          ],
          alignment: 'justify',
          bold: true,
        },

        //total VAT
        {
          columns: [
            {
              text: "$",
              alignment: "left",
              fontSize: 6,
              margin: [0, 1],
              width: 5,
            },
            {
              text: totalVat ? this.decimalPipe.transform(totalVat, '1.2-2') : '0.00',
              alignment: "right",
              margin: [0, 1],
              fontSize: 6,
              width: 52,
            },
          ],
          alignment: 'justify',
          bold: true,
        },

        //Grand total
        {
          columns: [
            {
              text: "$",
              margin: [0, 1],
              alignment: "left",
              fontSize: 6,
              width: 5,
            },
            {
              text: totalGrand ? this.decimalPipe.transform(totalGrand, '1.2-2') : '0.00',
              margin: [0, 1],
              alignment: "right",
              fontSize: 6,
              width: 52,
            },
          ],
          alignment: 'justify',
          bold: true,
        },
      ],
      [
        { text: "", border: [false, false, false, false] },
        { text: "", border: [false, false, false, false], },
        {
          text: [
            { text: "សរុបប្រាក់រៀល ", font: 'khmerFont' },
            { text: "Grand Total (Riel)" }
          ],
          fontSize: 6,
          alignment: 'right',
          border: [false, false, false, false],
          bold: true,
          colSpan: 2
        },
        { text: "", border: [false, false, false, false] },
        // total amount in riel
        {
          columns: [
            {
              text: "R",
              margin: [0, 1],
              alignment: "left",
              fontSize: 6,
              width: 5,
            },
            {
              text: (totalAmount * billing.exchangeRate) ? this.decimalPipe.transform((totalAmount * billing.exchangeRate), '1.0-0') : '0.00',
              margin: [0, 1],
              alignment: "right",
              fontSize: 6,
              width: 52,
            },
          ],
          alignment: 'justify',
          bold: true,
        },

        //total VAT in riel
        {
          columns: [
            {
              text: "R",
              margin: [0, 1],
              alignment: "left",
              fontSize: 6,
              width: 5,
            },
            {
              text: (totalVat * billing.exchangeRate) ? this.decimalPipe.transform((totalVat * billing.exchangeRate), '1.0-0') : '0.00',
              margin: [0, 1],
              alignment: "right",
              fontSize: 6,
              width: 52,
            },
          ],
          alignment: 'justify',
          bold: true,
        },

        //total Grand in riel
        {
          columns: [
            {
              text: "R",
              margin: [0, 1],
              alignment: "left",
              fontSize: 6,
              width: 5,
            },
            {
              text: (totalGrand * billing.exchangeRate) ? this.decimalPipe.transform((totalGrand * billing.exchangeRate), '1.0-0') : '0.00',
              margin: [0, 1],
              alignment: "right",
              fontSize: 6,
              width: 52,
            },
          ],
          alignment: 'justify',
          bold: true,
        },

      ],
      [
        { text: "", border: [false, false, false, false] },
        { text: "", border: [false, false, false, false] },//left top  right bottom
        {
          text: [
            { text: "អត្រាប្តូរប្រាក់រៀល ", font: 'khmerFont' },
            { text: "(1USD = Riel)" }
          ],
          fontSize: 6,
          alignment: 'right',
          border: [false, false, false, false],
          bold: true,
          colSpan: 2
        },
        { text: "", border: [false, false, false, false] },
        {
          columns: [
            {
              text: "R",
              margin: [0, 1],
              alignment: "left",
              fontSize: 6,
              width: 5,
            },
            {
              text: billing.exchangeRate ? billing.exchangeRate.toLocaleString('en-US') : "",
              margin: [0, 1],
              alignment: "right",
              fontSize: 6,
              width: 179,
            },
          ],
          bold: true,
          alignment: 'justify',
          colSpan: 3
        },
        { text: "", border: [false, false, false, false] },
        { text: "", border: [false, false, false, false] },

      ],
    ]

    // push item to table
    if (items.length) {
      content = [];
      tableContent.push(...items);

      if (billing.reference) {
        tableContent.push(...reference)
      }

      if (!billing.isRemark && billing.reference) {
        tableContent.push(blank_cell);
      }

      if (billing.isRemark) {
        tableContent.push(...remarkAmount);
      }
    }

    if (itemfooter.length) {
      content = [];
      tableContent.push(...itemfooter)
    }

    //table width content
    tableItems = [
      {
        style: { fontSize: 9 },
        table: {
          headerRows: 1,
          widths: [15, 230, 35, 56, 56, 56, 56],
          body: tableContent,
        },
        layout: {
          hLineWidth: function () {
            return 0.1;
          },
          vLineWidth: function () {
            return 0.1;
          }
        }
      },
    ];

    //bank info
    let bank_info: any = [
      {
        text: [
          { text: "1. " },
          { text: "ពត៌មានធនាគារសម្រាប់ការទូទាត់ ", font: 'khmerFont' },
          { text: "/ Bank information for payment:" },
        ],
        margin: [0, 2],
        fontSize: 7,
      },
      {
        stack: [
          {
            columns: [
              {
                text: "ឈ្មោះគណនី",
                font: 'khmerFont',
                fontSize: 7,
                width: 60,
              },
              {
                text: "Beneficiary Name:",
                fontSize: 7,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.beneficiary_name : "",
                fontSize: 7,
                // width: 200,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: "លេខគណនី",
                font: 'khmerFont',
                fontSize: 7,
                width: 60,
              },
              {
                text: "Account Number:",
                fontSize: 7,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.acc_number : "",
                fontSize: 7,
                width: 150,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: [
                  {
                    text: "លេខ ",
                    font: 'khmerFont',
                  },
                  {
                    text: "SWIFT"
                  }
                ],
                fontSize: 7,
                width: 60,
              },
              {
                text: "Swift Code:",
                fontSize: 7,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.swift_code : "",
                fontSize: 7,
                width: 150,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: "ឈ្មោះធនាគារ",
                font: 'khmerFont',
                fontSize: 7,
                width: 60,
              },
              {
                text: "Beneficiary Bank Name:",
                fontSize: 7,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.bank_name : "",
                fontSize: 7,
                width: 150,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: "អាស័យដ្ឋានធនាគារ",
                font: 'khmerFont',
                fontSize: 7,
                width: 60,
              },
              {
                text: "Bank Address:",
                fontSize: 7,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.bank_address : "",
                fontSize: 7,
                width: 300,
              }
            ],
            alignment: 'justify',
          },
        ],
        margin: [15, 2],
        bold: true,
      },
      {
        text: "2. All transactions are subject to the Company's Standard Trading Conditions (copy is available upon request)," + '\n' +
          "which in certain circumstances limit or exempt the Company's liability.",
        margin: [0, 2],
        fontSize: 7
      },
    ];

    //signature
    const showSellerSignature =
      (
        billing.billingStatusID === this.billingStatusApproveID ||
        billing.billingStatusID === this.billingStatusCompleteID
      );

    const signature = this.buildTwoColumnSignature({
      billing,
      showSellerSignature,
      showStamp: true,
    });

    //push element to the contents
    content.push(invoiceHeader);
    content.push([
      {
        text: '  ',
        fontSize: 6,
        margin: [0, 1, 0, 0],
      },
    ]);
    content.push(tableBookingInfo)
    content.push([
      {
        text: '  ',
        fontSize: 6,
        margin: [0, 1, 0, 0],
      },
    ]);
    content.push(tableItems);
    content.push([
      {
        text: '  ',
        fontSize: 6,
        margin: [0, 1, 0, 0],
      },
    ]);

    if (billing.isBankAccount) {
      content.push(bank_info)
    }

    content.push([
      {
        text: '  ',
        fontSize: 6,
        margin: [0, 1, 0, 0],
      },
    ]);
    content.push(signature)

    var dd = {
      info: {
        title: billing.billingStatusID == this.billingStatusCompleteID ? fileName_completed : fileName,
        // author: 'john doe',
        // subject: 'subject of document',
        // keywords: 'keywords for document',
      },
      pageSize: 'A4',
      pageOrientation: 'portrait',
      pageMargins: [20, 30],
      content: content,
      images: this.imageVars,
      styles: {
        organizationNameKH: {
          fontSize: 16,
          bold: true,
          font: 'khmerFont',
        },
      },

      defaultStyle: {
        fontSize: 9,
        lineHeight: 1,
        color: '#000',
        font: 'Roboto',
      },
    };

    // download and print page
    if (billing.isDownload) {
      await this.simulatePdfGenerationExpense(dd, index);
      return this.completedDownloads;

    } else {
      pdfMake.createPdf(dd).print();
    }

  }

  //#region Credit Note Reimbusement(CR)
  async onPrintBillingCriditnotereimbusement(billing: BillingModuleRequest, index: number) {
    let title = billing.billingType.value;
    let baseUrl = window.location.origin;
    //font
    (<any>pdfMake).fonts = {
      khmerFont: {
        normal: baseUrl + '/assets/fonts/Hanuman-Regular.ttf',
        bold: baseUrl + '/assets/fonts/Hanuman-Bold.ttf',
      },
      khmerOSMuol: {
        normal: baseUrl + '/assets/fonts/KhmerOSmuol.ttf',
        bold: baseUrl + '/assets/fonts/KhmerOSmuol.ttf',
      },
      khmerMuol: {
        normal: baseUrl + '/assets/fonts/KhmerMuol.ttf',
        bold: baseUrl + '/assets/fonts/KhmerMuol.ttf',
      },
      khmerOSbattambang: {
        normal: baseUrl + '/assets/fonts/KhmerOSBattambang-Regular.ttf',
        bold: baseUrl + '/assets/fonts/KhmerOSBattambang-Bold.ttf',
      },
      Quicksand: {
        normal: baseUrl + '/assets/fonts/Quicksand-Regular.ttf',
        bold: baseUrl + '/assets/fonts/Quicksand-Bold.ttf',
      },
      Noto: {
        normal: baseUrl + '/assets/fonts/NotoSansSC-Regular.otf',
      },
      Roboto: {
        normal: baseUrl + '/assets/fonts/Roboto-Regular.ttf',
        bold: baseUrl + '/assets/fonts/Roboto-Bold.ttf',
        italics: baseUrl + '/assets/fonts/Roboto-Italic.ttf',
      },
    };

    let logo = billing.isLogo == true ? {
      image: this.logo,
      width: 100,
    } : {};

    let heading = billing.isHeader == true ? {
      text: [
        {
          text: this.nameKh,
          fontSize: 8,
          bold: true,
          font: 'khmerOSMuol',
          margin: [8, 0]
        },
        { text: '\n' },
        {
          text: this.nameEn,
          fontSize: 8,
          bold: true,
        },
        { text: '\n' },
        {
          text: [
            {
              text: [
                {
                  text: "លេខអត្តសញ្ញាណកម្ម អតប ",
                  font: 'khmerFont',
                  fontSize: 7,
                },
                {
                  text: "(VAT TIN) : " + this.vatNo,
                  fontSize: 7,
                }
              ],
            },
            { text: '\n' },
            {
              text: this.addressKh,
              font: 'khmerFont',
              fontSize: 7,
            }
          ],
          // fontSize: 5,
        },
      ],
      margin: [90, 0, 0, 0], // [left, top, right, bottom]

    } : {};

    let jobNumber = billing.jobNumber ?
      {
        columns: [
          { text: "Job Number : ", alignment: 'right' },
          { text: billing.jobNumber, fontSize: 7, bold: true }
        ],
        alignment: 'justify',
        margin: [0, 2],
      } : {};

    let incNumber = billing.incNumber ?
      {
        columns: [
          { text: "Invoice Number : ", alignment: 'right' },
          { text: billing.incNumber, fontSize: 7, bold: true }
        ],
        alignment: 'justify',
        margin: [0, 2],
      } : {};

    let blank = "N/A"
    let containerList = billing.booking.container;
    let container = "";
    let containerSize = "";
    let qty = "";

    let quantityTotal = 0;
    let gwTotal = 0;
    let cbmTotal = 0;
    let qtyType = "";
    let gwType = "";
    let cbmType = "";
    let totalAmount = 0;

    // customer information
    let customerNameKh = billing.customerID ? billing.billingTo.nameKH ? billing.billingTo.nameKH : blank : billing.booking.customer.nameKH ? billing.booking.customer.nameKH : blank;
    let customerNameEn = billing.customerID ? billing.billingTo.name.toUpperCase() : billing.customerName ? billing.customerName.toUpperCase() : blank;
    let address = billing.customerID ? billing.billingTo.address1 ? billing.billingTo.address1 : blank : blank;
    let addressKh = billing.customerID ? billing.billingTo.address2 ? billing.billingTo.address2 : blank : blank;
    let vatNoCustomer = billing.customerID ? billing.billingTo.VATNo ? billing.billingTo.VATNo : blank : blank;
    let vatno = billing.vatNo ? billing.vatNo : vatNoCustomer;

    // booking information
    let billing_date = billing.billing_date != null ? this.datePip.formatdate(billing.billing_date, "dd-MMM-yy") : blank;
    let due_date = billing.due_date != null ? this.datePip.formatdate(billing.due_date, "dd-MMM-yy") : blank;
    let type = billing.booking.mode ? billing.booking.mode.value : blank;
    let mbl = billing.booking.mbl ? billing.booking.mbl : blank;
    let hbl = billing.booking.hbl ? billing.booking.hbl : blank;
    let bookingNumber = billing.booking.bookingNumber ? billing.booking.bookingNumber : blank;
    let commodity = billing.booking.commodity ? billing.booking.commodity : blank;
    let consignee = billing.booking.consignee ? billing.booking.consignee.name : blank;
    let shipper = billing.booking.shipperExporterSeller ? billing.booking.shipperExporterSeller.name : blank;
    let pol = billing.booking.pol ? billing.booking.pol.port.toUpperCase() : blank;
    let pod = billing.booking.pod ? billing.booking.pod.port.toUpperCase() : blank;
    let etaPOD = billing.booking.etaPOD ? this.datePip.formatdate(billing.booking.etaPOD, "dd-MMM-yy") : blank;
    let etdPOL = billing.booking.etdPOL ? this.datePip.formatdate(billing.booking.etdPOL, "dd-MMM-yy") : blank;
    let mode = billing.booking.mode != null ? billing.booking.mode.typeCode : "";
    let shippingMode = billing.booking.mode ? billing.booking.mode.value : "";
    let border = billing.booking.border ? billing.booking.border.value.toUpperCase() : blank;

    // remark information
    let remark = billing.exchangeRate_remark ? billing.exchangeRate_remark.toLocaleString('en-US') : "0.00";
    let total_remark = billing.total_remark ? billing.total_remark.toLocaleString('en-US') : "0.00";
    let balance_remark = billing.balance_remark ? billing.balance_remark.toLocaleString('en-US') : "0.00";
    let tax_paid_remark = billing.tax_paid_remark ? billing.tax_paid_remark.toLocaleString('en-US') : "0.00";
    let tax_due_balance_KHR = Number(Number(billing.total_remark) - (Number(billing.balance_remark) + Number(billing.tax_paid_remark)));
    let tax_due_balance_USD = billing.exchangeRate_remark ? (Number(tax_due_balance_KHR) / billing.exchangeRate_remark).toFixed(2) : "0.00";
    // check shipping mode
    this.checkMode = await this.onCheckShippingMode(shippingMode);

    //generate container, size, qty, qty type
    containerList.forEach(con => {
      quantityTotal += con.quantity;
      gwTotal += con.gw;
      cbmTotal += con.cbm;

      let conList = containerList.filter(cl => (cl.containerSize.toLowerCase() == con.containerSize.toLowerCase()) && con.isActive == 1);
      if (conList.length > 1) {
        for (let i = 1; i < conList.length; i++) {
          conList[i].isActive = 0;
        }
      }

      if (conList.length >= 1) {
        container += conList.length + "x" + con.containerSize + "/ ";
      }

    });

    //get first container info
    if (containerList.length > 0) {
      qtyType = containerList[0].quantityUnitType ? containerList[0].quantityUnitType.value : blank
      gwType = containerList[0].gwUnitType ? containerList[0].gwUnitType.value : blank
      cbmType = containerList[0].cbmUnitType ? containerList[0].cbmUnitType.value : blank
    }

    containerSize = container ? container.slice(0, -2) : blank;
    let containerNo = billing.container ? billing.container : blank;
    let cbm = mode == 1 ? "/ " + cbmTotal.toLocaleString('en-US') + " " + cbmType : "";
    qty = quantityTotal.toLocaleString('en-US') + " " + qtyType + "/ " + gwTotal.toLocaleString('en-US') + " " + gwType + cbm;
    // split container from text to array
    let containerNoArray = containerNo !== blank ? containerNo.split("/ ") : [];
    let chunkSize = Math.ceil(containerNoArray.length / 3);
    let firstArray = containerNoArray.slice(0, chunkSize);
    let secondArray = containerNoArray.slice(chunkSize, chunkSize * 2);
    let thirdArray = containerNoArray.slice(chunkSize * 2);
    let containerNo1 = "";
    let containerNo2 = "";
    let containerNo3 = "";
    firstArray.forEach(con => { containerNo1 += con + "\n" });
    secondArray.forEach(con => { containerNo2 += con + "\n" });
    thirdArray.forEach(con => { containerNo3 += con + "\n" });
    // billing information
    let revision = billing.numOfReject > 0 ? billing.numOfReject : 0;
    let invoiceNumber = billing.invoiceNumber ? billing.invoiceNumber : blank;
    // let user = billing.operation.firstName.toUpperCase();
    let userName = billing.operation.lastName.toUpperCase() + " " + billing.operation.firstName[0].toUpperCase() + billing.operation.firstName.substring(1).toLowerCase();
    let approveBy = billing.approveby ? billing.approveby.lastName.toUpperCase() + " " + billing.approveby.firstName[0].toUpperCase() + billing.approveby.firstName.substring(1).toLowerCase() : blank;
    // add mbl in file name
    let booking_number = billing.booking.bookingNumber ? billing.booking.bookingNumber : mbl;
    let mblNo = mode == 2 && !this.checkMode ? " - " + booking_number : "";
    let fileName = invoiceNumber + " - " + customerNameEn + mblNo + " - " + billing.CKSNFile + " - " + userName;
    let fileName_completed = invoiceNumber + " - " + billing.CKSNFile + " - " + billing_date + " - " + userName + " - " + approveBy + " - " + customerNameEn;
    let signatureName = "sovannary_signature1";

    //main content
    let content: any = [];

    //content header
    let invoiceHeader: any = [
      //header and logo
      {
        alignment: 'justify',
        columns: [
          logo,
          heading
        ],
        margin: [0, -10, 0, 0],
      },

      //title
      {
        text: [
          { text: title, fontSize: 10, },
        ],
        bold: true,
        alignment: "center",
        margin: [0, 15, 0, 12],
      },

      {
        columns: [
          {
            stack: [
              {
                columns: [
                  {
                    text: "ឈ្មោះក្រុមហ៊ុន ឬអតិថិជន : ",
                    font: 'khmerFont',
                    fontSize: 7,
                    margin: [0, 3],
                    width: 100,
                  },
                  customerNameKh != blank ? {
                    text: customerNameKh,
                    bold: true,
                    font: 'khmerOSbattambang',
                    fontSize: 7,
                    width: 250,
                  } : { text: customerNameKh, fontSize: 6, margin: [0, 3], }
                ],
                alignment: 'justify',
              },

              {
                columns: [
                  {
                    text: "Customer : ",
                    width: 100,
                  },
                  {
                    text: customerNameEn,
                    fontSize: 6,
                    width: 250,
                  }
                ],
                alignment: 'justify',
              },

              {
                columns: [
                  {
                    text: "Address : ",
                    margin: [0, 2],
                    width: 100,
                  },
                  {
                    stack: [
                      addressKh != blank ? {
                        text: addressKh,
                        font: 'khmerFont',
                        fontSize: 7,
                      } : {},
                      address != blank ? {
                        text: address,
                        margin: [0, 1],
                        fontSize: 6,
                      } : {},

                      (addressKh == blank && address == blank) ? {
                        text: blank,
                        margin: [0, 1],
                        fontSize: 6,
                      } : {},
                    ],
                    margin: [0, 1],
                    width: 250,
                  },
                ],
                margin: [0, 1],
                alignment: 'justify',
              },

              {
                columns: [
                  {
                    text: [
                      { text: "លេខអត្តសញ្ញាណកម្មអតប ", font: 'khmerFont' },
                      { text: "(VAT TIN) : ", fontSize: 6 },
                    ],
                    margin: [0, 1],
                    width: 100,
                  },
                  {
                    text: vatno,
                    fontSize: 6,
                    margin: [0, 2],
                    width: 250,
                  }
                ],
                alignment: 'justify',
              },
            ],
            alignment: "left",
            width: 380,
          },

          {
            stack: [
              revision > 0 ? {
                columns: [
                  {
                    stack: [
                      { text: "Revision : ", margin: [0, 2], },
                    ],
                    alignment: 'right'
                  },
                  { text: revision, margin: [0, 2], }
                ],
                margin: [0, 2],
                alignment: 'justify',
              } : {},
              {
                columns: [
                  {
                    stack: [
                      { text: "លេខវិក្កយបត្រ : ", font: 'khmerFont', },
                      { text: "Invoice No : ", margin: [0, 2], },
                    ],
                    alignment: 'right'
                  },
                  { text: invoiceNumber, margin: [0, 7], bold: true }
                ],
                margin: [0, 2],
                alignment: 'justify',
              },
              {
                columns: [
                  {
                    stack: [
                      { text: "កាលបរិច្ឆេទ : ", font: 'khmerFont', },
                      { text: "Date : ", margin: [0, 2], },
                    ],
                    alignment: 'right'
                  },
                  { text: billing_date, margin: [0, 7], }
                ],
                margin: [0, 2],
                alignment: 'justify',
              },
              {
                columns: [
                  {
                    stack: [
                      { text: "ថ្ងៃផុតកំណត់បង់ប្រាក់ : ", font: 'khmerFont', },
                      { text: "Due Date : ", margin: [0, 2], },
                    ],
                    alignment: 'right'
                  },
                  { text: due_date, margin: [0, 7], }
                ],
                margin: [0, 2],
                alignment: 'justify',
              },
              {
                columns: [
                  jobNumber,
                ],
              },
              {
                columns: [
                  incNumber
                ],
              }
            ],
            width: 180,
          },
        ],
        fontSize: 7,
        columnGap: 15,
      },
    ];

    //Table items
    let tableBookingInfo;
    let tableItems;

    //Table content customer
    let tableContentCustomer: any = [];
    let bookInfo: any = [
      [
        {
          stack: [
            {
              columns: [
                { text: "POL : ", width: 40 },
                { text: pol },
              ],
              margin: [0, 1]
            },
            {
              columns: [
                { text: "POD : ", width: 40 },
                { text: pod },
              ],
              margin: [0, 1]
            },
          ],
          fontSize: 6,
        },
        {
          stack: [
            {
              columns: [
                { text: "ETD : ", width: 40 },
                { text: etdPOL },
              ],
              margin: [0, 1]
            },
            {
              columns: [
                { text: "ETA : ", width: 40 },
                { text: etaPOD },
              ],
              margin: [0, 1]
            },
          ],
          fontSize: 6,
        },
        {
          columns: [
            { text: mode == 1 ? "CNEE : " : "Shipper : ", width: 30 },
            { text: mode == 1 ? consignee : shipper },
          ],
          fontSize: 6,
          margin: [0, 1],
        }
      ],
      [
        {
          stack: [
            mode != 2 ? {
              columns: [
                { text: "BL# : ", width: 40 },
                { text: mbl },
              ],
              margin: [0, 1],
            } : {},
            mode == 2 && !this.checkMode ? {
              columns: [
                { text: "Booking No : ", width: 40 },
                { text: bookingNumber },
              ],
              margin: [0, 1],
            } : {},
            mode == 2 && this.checkMode ? {
              columns: [
                { text: "MBL : ", width: 40 },
                { text: mbl, font: 'khmerFont' },
              ],
              margin: [0, 1],
            } : {},
            mode == 2 && this.checkMode ? {
              columns: [
                { text: "HBL : ", width: 40 },
                { text: hbl, font: 'khmerFont' },
              ],
              margin: [0, 1],
            } : {},
          ],
          fontSize: 6,
        },
        {
          columns: [
            { text: "COMMODITY : ", width: 40 },
            { text: commodity, font: 'khmerFont' },
          ],
          fontSize: 6,
          margin: [0, 1],
        },
        {
          columns: [
            { text: "FILE : ", width: 30 },
            { text: billing.CKSNFile },
          ],
          fontSize: 6,
          margin: [0, 1],
        }
      ],
      [
        {
          stack: [
            {
              columns: [
                { text: "CTNR# : ", width: 40 },
                { text: containerSize }
              ]
            },
            containerNoArray.length <= 25 ? {
              columns: [
                { text: "", width: 40 },
                { text: containerNo1, with: '34%', lineHeight: 1.4 },
                { text: containerNo2, with: '33%', lineHeight: 1.4 },
                { text: containerNo3, with: '33%', lineHeight: 1.4 },
              ],
              margin: [0, 1],
            } : {
              columns: [
                { text: "", width: 40 },
                { text: containerNo }
              ],
              margin: [0, 1],
            }
          ],
          fontSize: 6
        },
        {
          columns: [
            { text: "Q'TY : ", width: 40 },
            { text: qty },
          ],
          fontSize: 6,
          margin: [0, 1],
        },
        {
          stack: [
            {
              columns: [
                { text: "TYPE : ", width: 30 },
                { text: type },
              ],
              margin: [0, 1],
            },
            mode != 2 || !this.checkMode ? {
              columns: [
                { text: "BORDER : ", width: 30 },
                { text: border },
              ],
              margin: [0, 1]
            } : {},
          ],
          fontSize: 6,
        },
      ],
    ];

    if (bookInfo.length) {
      content = [];
      tableContentCustomer.push(...bookInfo);
    }

    tableBookingInfo = [
      {
        style: { fontSize: 9 },
        table: {
          headerRows: 1,
          widths: [195, 165, 175],
          // widths: [170, 196, 170],
          body: tableContentCustomer,
        },
        layout: {
          hLineWidth: function () {
            return 0.1;
          },
          vLineWidth: function () {
            return 0.1;
          }
        }
      },
    ];

    //content body table header
    let tableHeader = [
      {
        text: [
          { text: "លរ" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "No", fontSize: 6, },
        ],
        alignment: 'center',
      },
      {
        text: [
          { text: "បណ្ណទូទាត់ជំនួស មុខទំនិញ និង សេវា ខាងក្រោម៖" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "Being disbursed for the below goods and services:", fontSize: 6, },
        ],
        alignment: 'center',
      },
      {
        text: [
          { text: "បរិមាណ" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "Quantity", fontSize: 6, },
        ],
        alignment: 'center',
      },
      {
        text: [
          { text: "តម្លៃឯកតា" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "Rate", fontSize: 6, },
        ],
        alignment: 'center',
      },
      {
        text: [
          { text: "តម្លៃសរុប" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "Amount", fontSize: 6, },
        ],
        alignment: 'center',
      },
    ];

    // blank cell
    let blank_cell = [
      { text: "", margin: [0, 5], },
      { text: "", margin: [0, 5], },
      { text: "", margin: [0, 5], },
      { text: "", margin: [0, 5], },
      { text: "", margin: [0, 5], }
    ]

    // reference invoice
    let reference = [
      [
        { text: "" },
        {
          text: billing.reference,
          fontSize: 6,
          bold: true,
          margin: [0, 2],
        },
        { text: "" },
        { text: "" },
        { text: "" },
        // { text: "" },
      ],
    ];

    // remark amount
    let remarkAmount = [
      [
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
      ],
      [
        { text: "" },
        {
          text: "Remark:",
          bold: true,
          fontSize: 6,
          margin: [0, 1],
          decoration: 'underline',
        },
        { text: "" },
        { text: "" },
        { text: "" }
      ],
      [
        { text: "" },
        {
          text: "Exchange rate 1USD = " + remark + " Riel " + billing.remarkType,
          fontSize: 6,
          margin: [0, 1],
          italics: true,
        },
        { text: "" },
        { text: "" },
        { text: "" }
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Total Import Custom Duty & Tax:",
              alignment: 'right',
              fontSize: 6,
              margin: [0, 1],
              width: 150,
            },
            {
              text: "KHR " + total_remark,
              alignment: 'right',
              fontSize: 6,
              margin: [0, 1],
              width: 85,
            },
          ],
          alignment: 'justify',
        },
        { text: "" },
        { text: "" },
        { text: "" }
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Balance with customs' account (if any):",
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 150,
            },
            {
              text: "KHR " + balance_remark,
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 85,
            },
          ],
          alignment: 'justify',
        },

        { text: "" },
        { text: "" },
        { text: "" }
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Custom duty & tax paid by Customer:",
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 150,
            },
            {
              text: "KHR " + tax_paid_remark,
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 85,
            },
          ],
          alignment: 'justify',
        },

        { text: "" },
        { text: "" },
        { text: "" }
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Tax Due Balance in KHR:",
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 150,
            },
            {
              text: [
                { text: "KHR " },
                { text: tax_due_balance_KHR ? tax_due_balance_KHR.toLocaleString('en-US') : "0.00" }
              ],
              alignment: 'right',
              bold: true,
              margin: [0, 1],
              fontSize: 6,
              width: 85,
            },
          ],
          alignment: 'justify',
        },

        { text: "" },
        { text: "" },
        { text: "" }
      ],
      [
        { text: "" },
        {
          columns: [
            {
              text: "Tax Due Balance in USD:",
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 150,
            },
            {
              text: "$ " + tax_due_balance_USD,
              alignment: 'right',
              bold: true,
              margin: [0, 1],
              fontSize: 6,
              width: 85,
            },
          ],
          alignment: 'justify',
        },

        { text: "" },
        { text: "" },
        { text: "" }
      ],
      [
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], },
        { text: "", margin: [0, 5], }
      ],

    ];

    let tableContent: any = [];
    tableContent.push(tableHeader);
    let items: any = [];

    //Loop to display billing item
    billing.rateService.forEach((value: any, index: any) => {
      let description = value.Description ? " (" + value.Description + ")" : "";
      //Calculate price
      let unitPrice = value.Cost ? this.decimalPipe.transform(value.Cost, '1.2-3') : '0.00';
      let totalPrice: any = value.Cost * value.quantity;
      totalAmount = totalAmount + (Number(value.Cost) * Number(value.quantity));

      items.push([
        {
          text: index + 1,
          margin: [0, 1],
          alignment: 'center',
          fontSize: 6,
        },
        {
          columns: [
            {
              text: value.ratesBilling.Kh_name,
              font: 'khmerFont',
              fontSize: 7,
              width: 120,
            },
            { text: "  " },
            {
              text: value.ratesBilling.En_name + description,
              fontSize: 6,
              width: 120,
              margin: [0, 2],
            },
          ],
          fontSize: 7,
        },

        {
          text: value.quantity.toLocaleString('en-US'),
          margin: [0, 1],
          alignment: 'center',
          fontSize: 6,
        },
        {
          columns: [
            {
              text: "$",
              alignment: 'left',
              margin: [0, 1],
              fontSize: 6,
              width: 5,
            },
            {
              text: unitPrice,
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 60,
            },
          ],
          alignment: 'justify',
        },
        {
          columns: [
            {
              text: "$",
              alignment: 'left',
              margin: [0, 1],
              fontSize: 6,
              with: 5
            },
            {
              text: totalPrice ? this.decimalPipe.transform(totalPrice, '1.2-2') : '0.00',
              alignment: 'right',
              margin: [0, 1],
              fontSize: 6,
              width: 72,
            },
          ],
          alignment: 'justify',
        },
        // {
        //   columns: [
        //     {
        //       text: "R",
        //       alignment: 'left',
        //       margin: [0, 1],
        //       fontSize: 6,
        //       width: 5,
        //     },
        //     {
        //       text: totalPrice * billing.exchangeRate ? this.decimalPipe.transform((totalPrice * billing.exchangeRate), '1.0-0') : "-",
        //       alignment: 'right',
        //       margin: [0, 1],
        //       fontSize: 6,
        //       width: 80,
        //     },
        //   ],
        //   alignment: 'justify',
        // },
      ])
    });

    //footer
    let itemfooter: any = [
      [
        {
          text: userName,
          border: [false, false, false, false],
          fontSize: 6,
          colSpan: 2,
          margin: [-5, 1],
        },
        { text: "", border: [false, false, false, false] },
        {
          text: [
            {
              text: "សរុបរួមជាដុល្លា ",
              font: 'khmerFont',
            },
            {
              text: "/Grand Total (USD)",
            }
          ],
          fontSize: 7,
          alignment: 'right',
          border: [false, false, false, false],
          bold: true,
          colSpan: 2
        },
        { text: "", border: [false, false, false, false] },
        {
          columns: [
            {
              text: "$",
              alignment: "left",
              fontSize: 7,
              width: 5,
              margin: [0, 1],
            },
            {
              text: totalAmount ? this.decimalPipe.transform(totalAmount, '1.2-2') : '0.00',
              alignment: "right",
              fontSize: 7,
              width: 80,
              margin: [0, 1],
            },
          ],
          alignment: 'justify',
          bold: true,
        },
      ],
      [
        { text: "", border: [false, false, false, false] },
        {
          text: "",
          border: [false, false, false, false] //left top  right bottom 
        },
        // Customer Depoit
        {
          text: [
            { text: "បុរេប្រទានពីអតិថិជន ", font: 'khmerFont' },
            { text: "/Customer Advance (USD)" }
          ],
          alignment: 'right',
          fontSize: 7,
          border: [false, false, false, false],
          bold: true,
          colSpan: 2
        },
        { text: "", border: [false, false, false, false] },
        {
          columns: [
            {
              text: "$",
              alignment: "left",
              fontSize: 7,
              width: 5,
              margin: [0, 1],
            },
            {
              text: billing.deposit ? this.decimalPipe.transform(billing.deposit, '1.2-2') : '0.00',
              alignment: "right",
              fontSize: 7,
              width: 80,
              margin: [0, 1],
            },
          ],
          alignment: 'justify',
          bold: true,
        },
      ],
      [
        { text: "", border: [false, false, false, false] },
        { text: "", border: [false, false, false, false] }, //left top  right bottom
        {
          text: [
            { text: "សមតុល្យសំណងជាដុល្លា ", font: 'khmerFont' },
            { text: "/Due Balance (USD)" }
          ],
          alignment: 'right',
          fontSize: 7,
          border: [false, false, false, false],
          bold: true,
          colSpan: 2
        },
        { text: "", border: [false, false, false, false] },
        //total Grand
        {
          columns: [
            {
              text: "$",
              alignment: "left",
              fontSize: 7,
              width: 5,
              margin: [0, 1],
            },
            {
              text: totalAmount - billing.deposit ? this.decimalPipe.transform((totalAmount - billing.deposit), '1.2-2') : '0.00',
              alignment: "right",
              fontSize: 7,
              width: 80,
              margin: [0, 1],
            },
          ],
          alignment: 'justify',
          bold: true,
        },
      ],
    ]

    // push item to table
    if (items.length) {
      content = [];
      tableContent.push(...items);

      if (billing.reference) {
        tableContent.push(...reference)
      }

      if (!billing.isRemark && billing.reference) {
        tableContent.push(blank_cell);
      }

      if (billing.isRemark) {
        tableContent.push(...remarkAmount);
      }
    }

    if (itemfooter.length) {
      content = [];
      tableContent.push(...itemfooter)
    }

    //table width content
    tableItems = [
      {
        style: { fontSize: 9 },
        table: {
          headerRows: 1,
          widths: [15, 287, 50, 83, 84],
          body: tableContent,
        },
        layout: {
          hLineWidth: function () {
            return 0.1;
          },
          vLineWidth: function () {
            return 0.1;
          }
        }
      },
    ];

    //bank info
    let bank_info: any = [
      {
        text: [
          { text: "1. " },
          { text: "ពត៌មានធនាគារសម្រាប់ការទូទាត់ ", font: 'khmerFont' },
          { text: "/ Bank information for payment:" },
        ],
        margin: [0, 2],
        fontSize: 7,
      },
      {
        stack: [
          {
            columns: [
              {
                text: "ឈ្មោះគណនី",
                font: 'khmerFont',
                fontSize: 7,
                width: 60,
              },
              {
                text: "Beneficiary Name:",
                fontSize: 7,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.beneficiary_name : "",
                fontSize: 7,
                // width: 200,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: "លេខគណនី",
                font: 'khmerFont',
                fontSize: 7,
                width: 60,
              },
              {
                text: "Account Number:",
                fontSize: 7,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.acc_number : "",
                fontSize: 7,
                width: 150,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: [
                  {
                    text: "លេខ ",
                    font: 'khmerFont',
                  },
                  {
                    text: "SWIFT"
                  }
                ],
                fontSize: 7,
                width: 60,
              },
              {
                text: "Swift Code:",
                fontSize: 7,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.swift_code : "",
                fontSize: 7,
                width: 150,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: "ឈ្មោះធនាគារ",
                font: 'khmerFont',
                fontSize: 7,
                width: 60,
              },
              {
                text: "Beneficiary Bank Name:",
                fontSize: 7,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.bank_name : "",
                fontSize: 7,
                width: 150,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: "អាស័យដ្ឋានធនាគារ",
                font: 'khmerFont',
                fontSize: 7,
                width: 60,
              },
              {
                text: "Bank Address:",
                fontSize: 7,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.bank_address : "",
                fontSize: 7,
                width: 300,
              }
            ],
            alignment: 'justify',
          },
        ],
        margin: [15, 2],
        bold: true,
      },
      {
        text: "2. All transactions are subject to the Company's Standard Trading Conditions (copy is available upon request)," + '\n' +
          "which in certain circumstances limit or exempt the Company's liability.",
        margin: [0, 2],
        fontSize: 7
      },
    ];

    //signature
    // let signature: any = [
    //   {
    //     columns: [
    //       {
    //         stack: [
    //           {
    //             text: "-----------------------------------------------------" + "\n",
    //             margin: [0, 55, 0, 0],
    //           },
    //           {
    //             text: [
    //               {
    //                 text: "ហត្ថលេខានិងឈ្មោះអតិថិជន",
    //                 font: 'khmerFont'
    //               },
    //               { text: "" + '\n' },
    //               {
    //                 text: "Customer's Signature & Name",
    //                 margin: [0, 3, 0, 0],
    //               },
    //             ],
    //             fontSize: 8,
    //             margin: [0, 3, 0, 0],
    //           },
    //         ],
    //         alignment: 'left',
    //       },
    //       { stack: [] },
    //       {
    //         stack: [
    //           {
    //             text: "-----------------------------------------------------" + "\n",
    //             margin: [0, 55, 0, 0],
    //           },
    //           {
    //             text: [
    //               {
    //                 text: "ហត្ថលេខានិងឈ្មោះអ្នកលក់",
    //                 font: 'khmerFont'
    //               },
    //               { text: "" + '\n' },
    //               {
    //                 text: "Seller's Signature & Name",
    //                 margin: [0, 3, 0, 0],
    //               },
    //             ],
    //             fontSize: 8,
    //             margin: [0, 3, 0, 0],
    //           },
    //         ],
    //       },
    //     ]
    //   },

    // ];

    //signature
    const showSellerSignature =
      (
        billing.billingStatusID === this.billingStatusApproveID ||
        billing.billingStatusID === this.billingStatusCompleteID
      );

    const signature = this.buildTwoColumnSignature({
      billing,
      showSellerSignature,
      showStamp: true,
    });

    //push element to the contents
    content.push(invoiceHeader);
    content.push([
      {
        text: '  ',
        fontSize: 6,
        margin: [0, 1, 0, 0],
      },
    ]);
    content.push(tableBookingInfo)
    content.push([
      {
        text: '  ',
        fontSize: 6,
        margin: [0, 1, 0, 0],
      },
    ]);
    content.push(tableItems);
    content.push([
      {
        text: '  ',
        fontSize: 6,
        margin: [0, 1, 0, 0],
      },
    ]);

    if (billing.isBankAccount) {
      content.push(bank_info)
    }

    content.push([
      {
        text: '  ',
        fontSize: 6,
        margin: [0, 1, 0, 0],
      },
    ]);
    content.push(signature)

    var dd = {
      info: {
        title: billing.billingStatusID == this.billingStatusCompleteID ? fileName_completed : fileName,
        // author: 'john doe',
        // subject: 'subject of document',
        // keywords: 'keywords for document',
      },
      pageSize: 'A4',
      pageOrientation: 'portrait',
      pageMargins: [20, 30],
      content: content,
      images: this.imageVars,
      styles: {
        organizationNameKH: {
          fontSize: 16,
          bold: true,
          font: 'khmerFont',
        },
      },

      defaultStyle: {
        fontSize: 9,
        lineHeight: 1,
        color: '#000',
        font: 'Roboto',
      },
    };

    // download and print page
    if (billing.isDownload) {
      await this.simulatePdfGenerationExpense(dd, index);
      return this.completedDownloads;
    } else {
      pdfMake.createPdf(dd).print();
    }
  }

  //#region Billing for customer Maersk Format trucking
  async onPrintBillingMaersk(billing: BillingModuleRequest, index: number) {
    let title = billing.billingType.value;
    let titleKh = billing.billingType.valueKh;
    let baseUrl = window.location.origin;
    //font
    (<any>pdfMake).fonts = {
      khmerFont: {
        normal: baseUrl + '/assets/fonts/Hanuman-Regular.ttf',
        bold: baseUrl + '/assets/fonts/Hanuman-Bold.ttf',
      },
      khmerOSMuol: {
        normal: baseUrl + '/assets/fonts/KhmerOSmuol.ttf',
        bold: baseUrl + '/assets/fonts/KhmerOSmuol.ttf',
      },
      khmerMuol: {
        normal: baseUrl + '/assets/fonts/KhmerMuol.ttf',
        bold: baseUrl + '/assets/fonts/KhmerMuol.ttf',
      },
      khmerOSbattambang: {
        normal: baseUrl + '/assets/fonts/KhmerOSBattambang-Regular.ttf',
        bold: baseUrl + '/assets/fonts/KhmerOSBattambang-Bold.ttf',
      },
      Quicksand: {
        normal: baseUrl + '/assets/fonts/Quicksand-Regular.ttf',
        bold: baseUrl + '/assets/fonts/Quicksand-Bold.ttf',
      },
      Noto: {
        normal: baseUrl + '/assets/fonts/NotoSansSC-Regular.otf',
      },
      Roboto: {
        normal: baseUrl + '/assets/fonts/Roboto-Regular.ttf',
        bold: baseUrl + '/assets/fonts/Roboto-Bold.ttf',
        italics: baseUrl + '/assets/fonts/Roboto-Italic.ttf',
      },
    };

    let logo = billing.isLogo == true ? {
      image: this.logo,
      width: 90,
    } : {};

    let heading = billing.isHeader == true ? {
      text: [
        {
          text: this.nameKh,
          fontSize: 7,
          bold: true,
          font: 'khmerOSMuol',
          margin: [8, 0]
        },
        { text: '\n' },
        {
          text: this.nameEn,
          fontSize: 7,
          bold: true,
        },
        { text: '\n' },
        {
          text: [
            {
              text: [
                {
                  text: "លេខអត្តសញ្ញាណកម្ម អតប ",
                  font: 'khmerFont',
                  fontSize: 6,
                },
                {
                  text: "(VAT TIN) : " + this.vatNo,
                  fontSize: 6,
                }
              ],
            },
            { text: '\n' },
            {
              text: this.addressKh,
              font: 'khmerFont',
              fontSize: 6,
            }
          ],
        },
      ],
      margin: [110, 0, 0, 0] // [left, top, right, bottom]
    } : {};

    let blank = "N/A"
    let containerList = billing.booking.container;
    let container = "";
    let containerSize = "";
    let totalAmount = 0;

    // customer information
    let customerNameKh = billing.customerID ? billing.billingTo.nameKH ? billing.billingTo.nameKH : blank : billing.booking.customer.nameKH ? billing.booking.customer.nameKH : blank;
    let customerNameEn = billing.customerID ? billing.billingTo.name.toUpperCase() : billing.customerName ? billing.customerName.toUpperCase() : blank;
    let address = billing.customerID ? billing.billingTo.address1 ? billing.billingTo.address1 : blank : blank;
    let addressKh = billing.customerID ? billing.billingTo.address2 ? billing.billingTo.address2 : blank : blank;
    let vatNoCustomer = billing.customerID ? billing.billingTo.VATNo ? billing.billingTo.VATNo : blank : blank;
    let vatno = billing.vatNo ? billing.vatNo : vatNoCustomer;
    let consignee = billing.booking.consignee ? billing.booking.consignee.name : blank;
    let shipper = billing.booking.shipperExporterSeller ? billing.booking.shipperExporterSeller.name : blank;
    let bookingNumber = billing.booking ? billing.booking.bookingNumber : blank;
    let mbl = billing.booking.mbl ? billing.booking.mbl : blank;

    // booking information
    let billing_date = billing.billing_date == null ? blank : this.datePip.formatdate(billing.billing_date, "dd-MMM-yy");
    let due_date = billing.due_date == null ? blank : this.datePip.formatdate(billing.due_date, "dd-MMM-yy");
    let mode = billing.booking.mode == null ? "" : billing.booking.mode.typeCode;

    //generate container, size, qty, qty type
    containerList.forEach(con => {
      let conList = containerList.filter(cl => (cl.containerSize.toLowerCase() == con.containerSize.toLowerCase()) && con.isActive == 1);
      if (conList.length > 1) {
        for (let i = 1; i < conList.length; i++) {
          conList[i].isActive = 0;
        }
      }

      if (conList.length >= 1) {
        container += conList.length + "x" + con.containerSize + "/ ";
      }

    });

    containerSize = container ? container.slice(0, -2) : blank;

    // billing information
    let revision = billing.numOfReject > 0 ? billing.numOfReject : 0;
    let invoiceNumber = billing.invoiceNumber ? billing.invoiceNumber : blank;
    // let user = billing.operation.firstName.toUpperCase();
    let userName = billing.operation.lastName.toUpperCase() + " " + billing.operation.firstName[0].toUpperCase() + billing.operation.firstName.substring(1).toLowerCase();
    let approveBy = billing.approveby ? billing.approveby.lastName.toUpperCase() + " " + billing.approveby.firstName[0].toUpperCase() + billing.approveby.firstName.substring(1).toLowerCase() : blank;
    // add mbl in file name
    let booking_number = billing.booking.bookingNumber ? billing.booking.bookingNumber : blank;
    let mblNo = mode == 2 && !this.checkMode ? " - " + booking_number : "";
    let fileName = invoiceNumber + " - " + customerNameEn + mblNo + " - " + billing.CKSNFile + " - " + userName;
    let fileName_completed = invoiceNumber + " - " + billing.CKSNFile + " - " + billing_date + " - " + userName + " - " + approveBy + " - " + customerNameEn;

    //main content
    let content: any = [];

    //content header
    let invoiceHeader: any = [
      //header and logo
      {
        alignment: 'justify',
        columns: [
          logo,
          heading
        ],
        margin: [0, -10, 0, 0],
      },

      //title
      {
        text: [
          { text: titleKh + '\n', font: 'khmerFont', fontSize: 8, margin: [0, 2] },
          { text: title, fontSize: 7, margin: [0, 2] },
        ],
        bold: true,
        alignment: "center",
        margin: [0, 12, 0, 12],
      },

      {
        columns: [
          // header left
          {
            stack: [
              {
                columns: [
                  {
                    text: "ឈ្មោះក្រុមហ៊ុន ឬអតិថិជន : ",
                    font: 'khmerFont',
                    fontSize: 6,
                    margin: [0, 3],
                    width: 90,
                  },
                  customerNameKh != blank ? {
                    text: customerNameKh,
                    bold: true,
                    font: 'khmerOSbattambang',
                    fontSize: 6,
                    width: 250,
                  } : { text: customerNameKh, fontSize: 6, margin: [0, 4] }
                ],
                alignment: 'justify',
              },

              {
                columns: [
                  {
                    text: "Customer : ",
                    width: 90,
                  },
                  {
                    text: customerNameEn,
                    fontSize: 6,
                    width: 250,
                  }
                ],
                margin: [0, 1],
                alignment: 'justify',
              },

              {
                columns: [
                  {
                    text: "Address : ",
                    margin: [0, 2],
                    width: 90,
                  },
                  {
                    stack: [
                      addressKh != blank ? {
                        text: addressKh,
                        font: 'khmerFont',
                        fontSize: 6,
                      } : {},
                      address != blank ? {
                        text: address,
                        margin: [0, 1],
                        fontSize: 6,
                      } : {},

                      (addressKh == blank && address == blank) ? {
                        text: blank,
                        margin: [0, 1],
                        fontSize: 6,
                      } : {},
                    ],
                    margin: [0, 1],
                    width: 250,
                  },
                ],
                margin: [0, 1],
                alignment: 'justify',
              },

              {
                columns: [
                  {
                    text: [
                      { text: "លេខអត្តសញ្ញាណកម្មអតប ", font: 'khmerFont' },
                      { text: "(VAT TIN) : " },
                    ],
                    width: 90,
                  },
                  {
                    text: vatno,
                    fontSize: 6,
                    margin: [0, 1],
                    width: 250,
                  }
                ],
                margin: [0, 1],
                alignment: 'justify',
              },
              {
                columns: [
                  {
                    text: mode == 1 ? "Consignee : " : "Shipper : ",
                    width: 90,
                  },
                  {
                    text: mode == 1 ? consignee : shipper,
                    width: 250,
                  }
                ],
                margin: [0, 1],
                alignment: 'justify',
              },

            ],
            alignment: "left",
            width: 380,
          },

          // header right
          {
            stack: [
              revision > 0 ? {
                columns: [
                  {
                    stack: [
                      { text: "Revision : " },
                    ],
                    alignment: 'right'
                  },
                  { text: revision }
                ],
                margin: [0, 2],
                alignment: 'justify',
              } : {},
              {
                text: [
                  { text: "លេខវិក្កយបត្រ ", font: 'khmerFont' },
                  { text: "Invoice No : " },
                  { text: invoiceNumber, bold: true }
                ],
                margin: [0, 2]
              },
              {
                text: [
                  { text: "កាលបរិច្ឆេទ ", font: 'khmerFont' },
                  { text: "Date : " },
                  { text: billing_date }
                ],
                margin: [0, 2]
              },
              {
                text: [
                  { text: "ថ្ងៃផុតកំណត់បង់ប្រាក់ ", font: 'khmerFont' },
                  { text: "Due Date : " },
                  { text: due_date }
                ],
                margin: [0, 2]
              },
              {
                text: [
                  { text: "C/NN : " },
                  { text: containerSize }
                ],
                margin: [0, 2]
              },
              {
                text: [
                  { text: mode == 1 ? "MBL : " : "BookingNo : " },
                  { text: mode == 1 ? mbl : bookingNumber }
                ],
                margin: [0, 2]
              },
              {
                text: [
                  { text: "FILE : " },
                  { text: billing.CKSNFile, bold: true }
                ],
                margin: [0, 2]
              },
            ],
            alignment: 'right',
          },
        ],
        fontSize: 6,
        columnGap: 15,
      },
    ];

    //Table items
    let tableItems: any;

    //content body table header
    let tableHeader = [
      {
        text: [
          { text: "លរ" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "No", fontSize: 6, },
        ],
        alignment: 'center',
      },
      {
        text: [
          { text: "លេខសម្គាល់ដឹកជញ្ជូន" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "Freight Order (FRO)", fontSize: 6, },
        ],
        alignment: 'left',
      },
      {
        text: [
          { text: "លេខទូរ " + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "ContainerNo", fontSize: 6, },
        ],
        alignment: 'left',
      },
      {
        text: [
          { text: "បរិយាយថ្លៃសេវា" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "Charge Description  ", fontSize: 6, },
        ],
        alignment: 'left',
      },
      {
        text: [
          { text: "តម្លៃសរុប" + '\n', font: 'khmerFont', fontSize: 7, },
          { text: "Value/Amount (USD)", fontSize: 6, },
        ],
        alignment: 'center',
      },
    ];

    let tableContent: any = [];
    tableContent.push(tableHeader);
    let items: any = [];

    // Loop to display billing item
    let No = 0;
    billing.rateService.forEach((value: any) => {
      let unitPrice = value.Cost ? this.decimalPipe.transform(value.Cost, '1.2-3') : '0.00';
      totalAmount = totalAmount + (Number(value.Cost) * Number(value.quantity));
      let description = value.Description ? " (" + value.Description + ")" : "";
      const serviceContainerList = (value.serviceContainer && value.serviceContainer.length > 0)
        ? value.serviceContainer.map((sc: any) => sc.container)
        : containerList;

      serviceContainerList.forEach(el => {
        No++;

        items.push([
          {
            text: No,
            margin: [0, 1],
            alignment: 'center',
            fontSize: 6,
          },
          {
            text: el.freightNo,
            margin: [0, 1],
            fontSize: 6,
          },
          {
            text: el.containerNo,
            margin: [0, 1],
            fontSize: 6,
          },
          {
            text: [
              {
                text: value.ratesBilling.Kh_name,
                font: 'khmerFont'
              },
              { text: " " },
              {
                text: value.ratesBilling.En_name + description
              },
            ],
            fontSize: 6,
            margin: [0, 1],
          },
          {
            columns: [
              {
                text: "$",
                alignment: 'left',
                margin: [0, 1],
                fontSize: 6,
                width: 5,
              },
              {
                text: unitPrice,
                alignment: 'right',
                margin: [0, 1],
                fontSize: 6,
                width: 80,
              },
            ],
            alignment: 'justify',
          },
        ])
      })
    });

    if (items.length) {
      content = [];
      tableContent.push(...items);
    }

    //footer
    // check billing type
    let isTaxInvoice = billing.billingType?.value.toLowerCase().includes(Criterial.billing_type_taxinvoice.toLowerCase());
    let itemfooter: any = [
      [
        {
          text: userName,
          border: [false, false, false, false],
          fontSize: 6,
          colSpan: 2,
          margin: [-5, 2],
        },
        { text: "", border: [false, false, false, false] },
        { text: "", border: [false, false, false, false] },
        {
          text: [
            { text: "សរុបរួមជាដុល្លា ", font: 'khmerFont' },
            { text: "Grand Total (USD)" }
          ],
          alignment: 'right',
          bold: true,
          fontSize: 6,
          margin: [0, 1],
        },
        {
          columns: [
            {
              text: "$",
              alignment: "left",
              fontSize: 6,
              width: 5,
              margin: [0, 1],
            },
            {
              text: totalAmount ? this.decimalPipe.transform(totalAmount, '1.2-2') : '0.00',
              alignment: "right",
              fontSize: 6,
              width: 80,
              margin: [0, 1],
            },
          ],
          alignment: 'justify',
          bold: true,
        },
      ],
      [
        { text: "", border: [false, false, false, false] },
        { text: "", border: [false, false, false, false] },
        { text: "", border: [false, false, false, false] },
        {
          text: [
            { text: "អត្រាប្តូរប្រាក់រៀល ", font: 'khmerFont' },
            { text: "Exchange rate (1USD = Riel)" }
          ],
          alignment: 'right',
          bold: true,
          fontSize: 6,
          margin: [0, 1],
        },
        {
          columns: [
            {
              text: "R",
              alignment: "left",
              fontSize: 6,
              width: 5,
              margin: [0, 1],
            },
            {
              text: billing.exchangeRate ? billing.exchangeRate.toLocaleString('en-US') : "",
              alignment: "right",
              fontSize: 6,
              width: 80,
              margin: [0, 1],
            },
          ],
          alignment: 'justify',
          bold: true,
        },
      ],
      [
        { text: "", border: [false, false, false, false] },
        { text: "", border: [false, false, false, false] },
        { text: "", border: [false, false, false, false] },
        {
          text: [
            { text: "សរុបប្រាក់រៀល ", font: 'khmerFont' },
            { text: "Grand Total (Riel)" }
          ],
          alignment: 'right',
          bold: true,
          fontSize: 6,
          margin: [0, 1],
        },
        {
          columns: [
            {
              text: "R",
              alignment: "left",
              fontSize: 6,
              width: 5,
              margin: [0, 1],
            },
            {
              text: billing.exchangeRate * totalAmount ? (billing.exchangeRate * totalAmount).toLocaleString('en-US') : '0.00',
              alignment: "right",
              fontSize: 6,
              width: 80,
              margin: [0, 1],
            },
          ],
          alignment: 'justify',
          bold: true,
        },
      ]
    ]

    // tax invoice footer 
    let vatAmount = totalAmount * 10 / 100;
    let grandTotalAmount = vatAmount + totalAmount;
    let taxItemFooter = [
      [
        {
          text: userName,
          border: [false, false, false, false],
          fontSize: 6,
          colSpan: 2,
          margin: [-5, 2],
        },
        { text: "", border: [false, false, false, false] },
        { text: "", border: [false, false, false, false] },
        {
          text: [
            { text: "តម្លៃសរុប ", font: 'khmerFont' },
            { text: "Sub Total" }
          ],
          alignment: 'right',
          bold: true,
          fontSize: 6,
          margin: [0, 1],
        },
        {
          columns: [
            {
              text: "$",
              alignment: "left",
              fontSize: 6,
              width: 5,
              margin: [0, 1],
            },
            {
              text: totalAmount ? this.decimalPipe.transform(totalAmount, '1.2-2') : '0.00',
              alignment: "right",
              fontSize: 6,
              width: 80,
              margin: [0, 1],
            },
          ],
          alignment: 'justify',
          bold: true,
        },
      ],
      [
        { text: "", border: [false, false, false, false] },
        { text: "", border: [false, false, false, false] },
        { text: "", border: [false, false, false, false] },
        {
          text: [
            { text: "តម្លៃអាករបន្ថែម ", font: 'khmerFont' },
            { text: "VAT 10%" }
          ],
          alignment: 'right',
          bold: true,
          fontSize: 6,
          margin: [0, 1],
        },
        {
          columns: [
            {
              text: "$",
              alignment: "left",
              fontSize: 6,
              width: 5,
              margin: [0, 1],
            },
            {
              text: vatAmount ? this.decimalPipe.transform(vatAmount, '1.2-2') : '0.00',
              alignment: "right",
              fontSize: 6,
              width: 80,
              margin: [0, 1],
            },
          ],
          alignment: 'justify',
          bold: true,
        },
      ],
      [
        { text: "", border: [false, false, false, false] },
        { text: "", border: [false, false, false, false] },
        { text: "", border: [false, false, false, false] },
        {
          text: [
            { text: "សរុបរួមជាដុល្លា ", font: 'khmerFont' },
            { text: "Grand Total (USD)" }
          ],
          alignment: 'right',
          bold: true,
          fontSize: 6,
          margin: [0, 1],
        },
        {
          columns: [
            {
              text: "$",
              alignment: "left",
              fontSize: 6,
              width: 5,
              margin: [0, 1],
            },
            {
              text: grandTotalAmount ? this.decimalPipe.transform(grandTotalAmount, '1.2-2') : '0.00',
              alignment: "right",
              fontSize: 6,
              width: 80,
              margin: [0, 1],
            },
          ],
          alignment: 'justify',
          bold: true,
        },
      ],
      [
        { text: "", border: [false, false, false, false] },
        { text: "", border: [false, false, false, false] },
        { text: "", border: [false, false, false, false] },
        {
          text: [
            { text: "អត្រាប្តូរប្រាក់រៀល ", font: 'khmerFont' },
            { text: "Exchange rate (1USD = Riel)" }
          ],
          alignment: 'right',
          bold: true,
          fontSize: 6,
          margin: [0, 1],
        },
        {
          columns: [
            {
              text: "R",
              alignment: "left",
              fontSize: 6,
              width: 5,
              margin: [0, 1],
            },
            {
              text: billing.exchangeRate ? billing.exchangeRate.toLocaleString('en-US') : "",
              alignment: "right",
              fontSize: 6,
              width: 80,
              margin: [0, 1],
            },
          ],
          alignment: 'justify',
          bold: true,
        },
      ],
      [
        { text: "", border: [false, false, false, false] },
        { text: "", border: [false, false, false, false] },
        { text: "", border: [false, false, false, false] },
        {
          text: [
            { text: "សរុបប្រាក់រៀល ", font: 'khmerFont' },
            { text: "Grand Total (Riel)" }
          ],
          alignment: 'right',
          bold: true,
          fontSize: 6,
          margin: [0, 1],
        },
        {
          columns: [
            {
              text: "R",
              alignment: "left",
              fontSize: 6,
              width: 5,
              margin: [0, 1],
            },
            {
              text: billing.exchangeRate * grandTotalAmount ? (billing.exchangeRate * grandTotalAmount).toLocaleString('en-US') : '',
              alignment: "right",
              fontSize: 6,
              width: 80,
              margin: [0, 1],
            },
          ],
          alignment: 'justify',
          bold: true,
        },
      ]
    ];

    // push table footer content
    if (isTaxInvoice) {
      content = [];
      if (taxItemFooter.length) {
        tableContent.push(...taxItemFooter)
      }
    } else {
      if (itemfooter.length) {
        tableContent.push(...itemfooter)
      }
    }

    //table width content item
    tableItems = [
      {
        style: { fontSize: 9 },
        table: {
          headerRows: 1,
          widths: [12, 120, 135, 165, 84],
          body: tableContent,
        },
        layout: {
          hLineWidth: function () {
            return 0.1;
          },
          vLineWidth: function () {
            return 0.1;
          }
        }
      }
    ];

    let not_for_declaration: any = [
      {
        stack: [
          {
            image: "not_for_declaration",
            width: 150,
            margin: [90, -50, 0, 0],
          }
        ]
      }
    ];

    //bank info
    let bank_info: any = [
      {
        stack: [
          {
            text: [
              { text: "1. " },
              { text: "ពត៌មានធនាគារសម្រាប់ការទូទាត់ ", font: 'khmerFont' },
              { text: "/ Bank information for payment:" },
            ],
            margin: [0, 2],
            fontSize: 6,
          },
        ]
      },
      {
        stack: [
          {
            columns: [
              {
                text: "ឈ្មោះគណនី",
                font: 'khmerFont',
                fontSize: 6,
                width: 60,
              },
              {
                text: "Beneficiary Name:",
                fontSize: 6,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.beneficiary_name : "",
                fontSize: 6,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: "លេខគណនី",
                font: 'khmerFont',
                fontSize: 6,
                width: 60,
              },
              {
                text: "Account Number:",
                fontSize: 6,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.acc_number : "",
                fontSize: 6,
                width: 150,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: [
                  {
                    text: "លេខ ",
                    font: 'khmerFont',
                  },
                  {
                    text: "SWIFT"
                  }
                ],
                fontSize: 6,
                width: 60,
              },
              {
                text: "Swift Code:",
                fontSize: 6,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.swift_code : "",
                fontSize: 6,
                width: 150,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: "ឈ្មោះធនាគារ",
                font: 'khmerFont',
                fontSize: 6,
                width: 60,
              },
              {
                text: "Beneficiary Bank Name:",
                fontSize: 6,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.bank_name : "",
                fontSize: 6,
                width: 150,
              }
            ],
            alignment: 'justify',
          },
          {
            columns: [
              {
                text: "អាស័យដ្ឋានធនាគារ",
                font: 'khmerFont',
                fontSize: 6,
                width: 60,
              },
              {
                text: "Bank Address:",
                fontSize: 6,
                width: 80,
              },
              {
                text: billing.bankAccount ? billing.bankAccount.bank_address : "",
                fontSize: 6,
                width: 300,
              }
            ],
            alignment: 'justify',
          },
        ],
        margin: [15, 2],
        bold: true,
      },
      {
        text: "2. All transactions are subject to the Company's Standard Trading Conditions (copy is available upon request)," + '\n' +
          "which in certain circumstances limit or exempt the Company's liability.",
        margin: [0, 2],
        fontSize: 6
      },
    ];

    //signature
    // let signature: any = [
    //   {
    //     columns: [
    //       {
    //         stack: [
    //           {
    //             text: "-----------------------------------------------------" + "\n",
    //             margin: [0, 55, 0, 0],
    //           },
    //           {
    //             text: [
    //               {
    //                 text: "ហត្ថលេខានិងឈ្មោះអតិថិជន",
    //                 font: 'khmerFont'
    //               },
    //               { text: "" + '\n' },
    //               {
    //                 text: "Customer's Signature & Name",
    //                 margin: [0, 3, 0, 0],
    //               },
    //             ],
    //             fontSize: 6,
    //             margin: [0, 3, 0, 0],
    //           },
    //         ],
    //         alignment: 'left',
    //       },
    //       { stack: [] },
    //       {
    //         stack: [
    //           {
    //             text: "-----------------------------------------------------" + "\n",
    //             margin: [0, 55, 0, 0],
    //           },
    //           {
    //             text: [
    //               {
    //                 text: "ហត្ថលេខានិងឈ្មោះអ្នកលក់",
    //                 font: 'khmerFont'
    //               },
    //               { text: "" + '\n' },
    //               {
    //                 text: "Seller's Signature & Name",
    //                 margin: [0, 3, 0, 0],
    //               },
    //             ],
    //             fontSize: 6,
    //             margin: [0, 3, 0, 0],
    //           },
    //         ],
    //       },
    //     ]
    //   },

    // ];

    //signature
    const showSellerSignature =
      (
        billing.billingStatusID === this.billingStatusApproveID ||
        billing.billingStatusID === this.billingStatusCompleteID
      );

    const signature = this.buildTwoColumnSignature({
      billing,
      showSellerSignature,
      showStamp: true,
    });

    //push element to the contents
    content.push(invoiceHeader);

    content.push([
      {
        text: '  ',
        fontSize: 6,
        margin: [0, 1],
      },
    ]);

    content.push(tableItems);

    content.push([
      {
        text: '  ',
        fontSize: 6,
        margin: [0, 1, 0, 0],
      },
    ]);

    if (billing.isNotDeclaration) {
      content.push(not_for_declaration);
    }

    if (billing.isBankAccount) {
      content.push(bank_info)
    }

    content.push([
      {
        text: '  ',
        fontSize: 6,
        margin: [0, 1, 0, 0],
      },
    ]);
    content.push(signature)

    //print page layout
    var dd = {
      info: {
        title: billing.billingStatusID == this.billingStatusCompleteID ? fileName_completed : fileName,
        // author: 'john doe',
        // subject: 'subject of document',
        // keywords: 'keywords for document',
      },
      pageSize: 'A4',
      pageOrientation: 'portrait',
      pageMargins: [20, 20],
      content: content,
      images: this.imageVars,
      styles: {
        organizationNameKH: {
          fontSize: 16,
          bold: true,
          font: 'khmerFont',
        },
      },

      defaultStyle: {
        fontSize: 9,
        lineHeight: 1,
        color: '#000',
        font: 'Roboto',
      },
    };

    // download and print page
    if (billing.isDownload) {
      await this.simulatePdfGenerationExpense(dd, index);
      return this.completedDownloads;

    } else {
      pdfMake.createPdf(dd).print();
    }
  }

  // generate download as PDF
  simulatePdfGenerationExpense(doc: any, index: number): Promise<void> {
    return new Promise(resolve => {
      setTimeout(() => {
        pdfMake.createPdf(doc).download(doc.info.title + '.pdf', () => {
          this.completedDownloads++;
          resolve();
        });
      }, index * 500); // Delay to prevent overlap
    });
  }

  // reset billing complted download
  onResetCompletedDownload() {
    this.completedDownloads = 0;
  }

  async onCheckShippingMode(mode: string): Promise<boolean> {
    if (!mode) return false;

    if (!this.airExportModeList?.length) {
      await this.loadAirExportModes();
    }

    return this.airExportModeList.some(item =>
      item.value.trim().toLowerCase().includes(mode.trim().toLowerCase())
    );

  }

  //#region Reusable Signature Builder
  private buildTwoColumnSignature(options: {
    billing: BillingModuleRequest;
    showSellerSignature?: boolean;
    showStamp?: boolean;
    lineTopMargin?: number;
    fontSize?: number;
    stampMargin?: number[];
    signatureMargin?: number[];
  }): any[] {
    const {
      showSellerSignature = false,
      showStamp = false,
      lineTopMargin = 55,
      fontSize = 7,
      stampMargin = [0, -11, 32, -28],
      signatureMargin = [0, 0, 40, -78],
    } = options;

    const { billing } = options;
    // const signatureName = this.isMaersk(billing) ? this.signatureName : billing.approveby?.signatureName ?? '';
    const signatureName = this.isMaersk(billing) ? this.signatureName : '';

    const sellerImages: any[] = showSellerSignature && signatureName
      ? [
        ...(showStamp ? [{ image: 'CKSN_stamp', width: 110, alignment: 'right', margin: stampMargin }] : []),
        { image: signatureName, width: 60, alignment: 'right', margin: signatureMargin },
      ]
      : [];

    return [
      {
        columns: [
          {
            stack: [
              {
                text: '-----------------------------------------------------\n',
                margin: [0, lineTopMargin, 0, 0],
              },
              {
                text: [
                  { text: 'ហត្ថលេខានិងឈ្មោះអតិថិជន', font: 'khmerFont' },
                  { text: '\n' },
                  { text: "Customer's Signature & Name", margin: [0, 3, 0, 0] },
                ],
                fontSize,
                margin: [0, 3, 0, 0],
              },
            ],
            alignment: 'left',
          },
          { stack: [] },
          {
            stack: [
              ...sellerImages,
              {
                text: '-----------------------------------------------------\n',
                margin: [0, lineTopMargin, 0, 0],
              },
              {
                text: [
                  { text: 'ហត្ថលេខានិងឈ្មោះអ្នកលក់', font: 'khmerFont' },
                  { text: '\n' },
                  { text: "Seller's Signature & Name", margin: [0, 3, 0, 0] },
                ],
                fontSize,
                margin: [0, 3, 0, 0],
              },
            ],
          },
        ],
      },
    ];
  }
  //#endregion

  loadAirExportModes(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.predataService.getPreDefinedsByCriterial(Criterial.air_export_mode).subscribe({
        next: res => {
          if (res?.status == StatusCode.success && res.body?.length > 0) {
            this.airExportModeList = res.body;
          }
          resolve();
        },
        error: err => reject(err)
      })
    })
  }
}
