import { Injectable } from '@angular/core';
import { BookingModel } from 'src/app/model/booking.model';
import { ExpenseOperationModulRequest } from 'src/app/model/expenst_operation.model';
import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';
import { ThcRequestModuleRequest } from 'src/app/model/thcRequest.model';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { ContainerModel } from 'src/app/model/container.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { ExpenseTemplateModel } from 'src/app/model/expensetemplate.model';
pdfMake.vfs = pdfFonts.pdfMake.vfs;

@Injectable({
  providedIn: 'root'
})

export class PrintPageComponentService {
  expStatusApproveID = Criterial.expense_status_approved;
  expStatusCompleteID = Criterial.expense_status_completed;
  baseUrl = window.location.origin;
  completedDownloads: number = 0;
  checkMode: boolean = false;
  land_air_export = "Land/Air Export";
  air_export = "Air Export";

  imageVars: any = {
    logo: this.baseUrl + '/assets/img/CKSN.png',
  };

  constructor(
    private datePip: DateFormatPipe
  ) { }

  // generate Base64 Image From URL
  getBase64ImageFromURL(url) {
    return new Promise((resolve, reject) => {
      var img = new Image();
      img.setAttribute("crossOrigin", "anonymous");

      img.onload = () => {
        var canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;

        var ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);

        var dataURL = canvas.toDataURL("image/png");

        resolve(dataURL);
      };

      img.onerror = error => {
        reject(error);
      };

      img.src = url;
    });
  }

  async onPrintBooking(booking: BookingModel) {
    let element: any = booking;
    let title = "SHIPMENT CHECKLIST";
    let baseUrl = window.location.origin;

    //font
    (<any>pdfMake).fonts = {
      khmerFont: {
        normal: baseUrl + '/assets/fonts/Hanuman-Regular.ttf',
        bold: baseUrl + '/assets/fonts/Hanuman-Bold.ttf',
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
        bold: baseUrl + '/assets/fonts/Roboto-Bold.ttf'
      }
    };

    booking.container.forEach(el => {
      let ex = el as ContainerModel;
      if (ex.etaborderDate != null) {
        ex.etaborderDate = this.datePip.formatdate(ex.etaborderDate, "dd-MMM-yy")
      }
      if (ex.clearanceDate != null) {
        ex.clearanceDate = this.datePip.formatdate(ex.clearanceDate, "dd-MMM-yy")
      }
      if (ex.pickUpDate != null) {
        ex.pickUpDate = this.datePip.formatdate(ex.pickUpDate, "dd-MMM-yy")
      }
      if (ex.deliveryDate != null) {
        ex.deliveryDate = this.datePip.formatdate(ex.deliveryDate, "dd-MMM-yy")
      }
    })

    let blank = ".......................................................";
    let user = element.operation.lastName.toUpperCase() + " " + element.operation.firstName[0].toUpperCase() + element.operation.firstName.substr(1).toLowerCase()
    let customer = booking.customer?.name.toUpperCase();
    let broker1 = booking.broker2 ? booking.broker2.name.toUpperCase() : blank;
    let broker = booking.broker ? booking.broker.name.toUpperCase() : blank;
    let printcustomercon = element.customer != undefined ? element.customer.contactName : blank
    let printshippingmode = element.modeID != null ? element.mode.value : blank
    let mode_type = element.modeID ? element.mode.typeCode : 1;
    let printincoterm = element.incoterm != null ? element.incoterm.value : blank
    let printshipper = element.shipperExporterSeller != null ? element.shipperExporterSeller.name : blank
    let printrate = element.selling != null ? element.selling : blank
    let printconee = element.consignee != null ? element.consignee.name : blank
    let businessPartner = booking.businessPartner ? booking.businessPartner.name.toUpperCase() : blank;
    let printnotifyparty = element.notifyParty != null ? element.notifyParty.name : blank
    let printagentcon = element.businessPartner != null && element.businessPartner.telephone != "" ? element.businessPartner.telephone : blank
    let printnotifypartycon = element.notifyParty != null && element.notifyParty.telephone1 != "" ? element.notifyParty.telephone1 : blank
    let printPOL_POD = element.pol != null && element.pod != null ? element.pol.port + " / " + element.pod.port : blank
    let printetdPOL = element.etdPOL != null ? this.datePip.formatdate(element.etdPOL, "dd-MMM-yyyy") : blank
    let printcommodity = element.commodity != null ? element.commodity : blank
    let printetaPOD = element.etaPOD != null ? this.datePip.formatdate(element.etaPOD, "dd-MMM-yyyy") : blank
    let printetaDestination = element.etaDestination != null ? this.datePip.formatdate(element.etaDestination, "dd-MMM-yyyy") : blank
    let printdem_det = element.dem != null && element.det != null ? element.dem + "/" + element.det : blank
    let mbl = (element.mbl != null && element.mbl != "N/A") ? element.mbl : blank;
    let bookingNumber = element.bookingNumber ? element.bookingNumber : blank;
    let carrier = booking.carrier ? booking.carrier.company.toUpperCase() : blank;
    let printpermitBy = element.permitBy != null ? element.permitBy.value : blank;
    let printdocRLSDate = element.docRLSDate != null ? this.datePip.formatdate(element.docRLSDate, "dd-MMM-yyyy") : blank;
    let printDocsubmit = element.docSubmitDate != null ? this.datePip.formatdate(element.docSubmitDate, "dd-MMM-yyyy") : blank;
    let printdocToBroker = element.docBrokerDate != null ? this.datePip.formatdate(element.docBrokerDate, "dd-MMM-yyyy") : blank;
    let bookingRemark = element.bookingremark;
    let fileName = `${title} - ${booking.CKSNFile} - ${user}`;

    let mblHeader = mode_type == 1 ? "MBL NO: " : "BOOKING NO: ";
    let mblValue = mode_type == 1 ? mbl : bookingNumber;

    let bodyDataContainer = [
      [
        { text: "No", style: "tableHeader" },
        { text: "Container", style: "tableHeader" },
        { text: "Size", style: "tableHeader" },
        { text: "Qty", style: "tableHeader" },
        { text: "Type", style: "tableHeader" },
        { text: "GW", style: "tableHeader" },
        { text: "ETABorder", style: "tableHeader" },
        { text: "Clearance", style: "tableHeader" },
        { text: "PickUp", style: "tableHeader" },
        { text: "Delivery", style: "tableHeader" },
        { text: "Delivery To", style: "tableHeader" },
        { text: "WH Contact", style: "tableHeader" },
      ],
    ]

    let index = 0;
    let totalQty = 0;
    let totalGw = 0;
    booking.container.forEach(con => {
      index += 1;
      totalQty = totalQty + con.quantity;
      totalGw = totalGw + con.gw;
      let qty = con.quantity?.toLocaleString('en-US');
      let gw = con.gw?.toLocaleString('en-US');

      let conItem: any = [
        { text: index, style: "textBody", },
        { text: con.containerNo, style: "textBody" },
        { text: con.containerSize ? con.containerSize : "", style: "textBody" },
        { text: qty, style: "textBody" },
        { text: con.quantityUnitType ? con.quantityUnitType.value : "", style: "textBody" },
        { text: gw, style: "textBody" },
        { text: con.etaborderDate != undefined ? con.etaborderDate : "", style: "textBody" },
        { text: con.clearanceDate != undefined ? con.clearanceDate : "", style: "textBody" },
        { text: con.pickUpDate != undefined ? con.pickUpDate : "", style: "textBody" },
        { text: con.deliveryDate != undefined ? con.deliveryDate : "", style: "textBody" },
        {
          text: con.multiDelivery.length > 0
            ? con.multiDelivery[0] != undefined
              ? con.multiDelivery[0].address.length >= 25
                ? con.multiDelivery[0].address.substring(0, 25) + "...\n"
                : con.multiDelivery[0].address + "\n"
              : ""
            : "",
          fontSize: 7,
          margin: [0, 0, 0, 1],
          font: 'khmerFont',
        },
        {
          text: con.multiDelivery.length > 0
            ? con.multiDelivery[0] != undefined
              ? con.multiDelivery[0].phoneContact
              : ""
            : "", style: "textBody",
        },
      ]

      bodyDataContainer.push(conItem)

    });

    let qty = totalQty.toLocaleString('en-US');
    let gw = totalGw.toLocaleString('en-US');
    let containerFooter: any = [
      { text: "", style: "textBody" },
      { text: "", style: "textBody" },
      { text: "Total: ", style: "textBody", bold: true },
      { text: qty, style: "textBody", bold: true, colSpan: 2, },
      { text: "", style: "textBody" },
      { text: gw, style: "textBody", bold: true, colSpan: 2, },
      { text: "", style: "textBody" },
      { text: "", style: "textBody" },
      { text: "", style: "textBody" },
      { text: "", style: "textBody" },
      { text: "", style: "textBody" },
      { text: "", style: "textBody" },
    ];

    bodyDataContainer.push(containerFooter);

    //main content
    let content: any = [
      {
        alignment: 'justify',
        columns: [
          //logo
          {
            image: "logo",
            width: 100,
          },
          //title
          {
            text: title,
            style: 'title'
          },
        ]
      },

      {
        columns: [
          {
            text: "",
            margin: [0, 0, 0, 5],
          },
          {
            text: "",
            style: "textHeader"
          },
          {
            text: "FILE NO: ",
            fontSize: 9,
            bold: true,
            margin: [0, 0, 0, 5]
          },
          {
            text: booking.CKSNFile,
            fontSize: 9,
            bold: true,
            margin: [0, 0, 0, 5]
          },
        ]
      },
      {
        style: "columnHeader",
        columns: [
          { text: "", style: "textHeader", },
          { text: "", style: "textHeader" },
          { text: "OPERATION BY: ", style: "textHeader" },
          { text: user, style: "textHeader" },
        ]

      },

      {
        style: "columnHeader",
        columns: [
          { text: "CUSTOMER INFORMATION: ", style: "textBoldHeader" },
          { text: "", style: "textHeader" },
          { text: "CAMBODIA BIZ PARTNER: ", style: "textBoldHeader" },
          { text: "", style: "textHeader" },
        ]
      },
      {
        style: "columnHeader",
        columns: [
          { text: "CUSTOMER NAME: ", style: "textHeader" },
          { text: customer, style: "textHeader" },
          { text: "BROKER1: ", style: "textHeader" },
          { text: broker1, style: "textHeader" },
        ]
      },
      {
        style: "columnHeader",
        columns: [
          { text: "CONTACT: ", style: "textHeader" },
          { text: printcustomercon, style: "textHeader" },
          { text: "BROKER2: ", style: "textHeader" },
          { text: broker, style: "textHeader" },
        ]
      },

      {
        style: "columnHeader",
        columns: [
          { text: "INCOTERM: ", style: "textHeader" },
          { text: printincoterm, style: "textHeader" },
          { text: "SHIPPING MODE: ", style: "textHeader" },
          { text: printshippingmode, style: "textHeader" },
        ]
      },
      {
        style: "columnHeader",
        columns: [
          { text: "SELLING RATE: ", style: "textHeader" },
          { text: printrate, style: "textHeader" },
          { text: "SHIPPER NAME: ", style: "textHeader" },
          { text: printshipper, style: "textHeader" },
        ]
      },
      {
        style: "columnHeader",
        columns: [
          { text: "", style: "textHeader" },
          { text: "", style: "textHeader" },
          { text: "CONSIGNEE NAME: ", style: "textHeader" },
          { text: printconee, style: "textHeader" },
        ]
      },
      { text: "OVERSEA AGENT: ", style: "textBoldHeader" },
      {
        style: "columnHeader",
        columns: [
          { text: "ORIGIN AGENT: ", style: "textHeader", },
          { text: businessPartner, style: "textHeader" },
          { text: "NOTIFY PARTY: ", style: "textHeader" },
          { text: printnotifyparty, style: "textHeader" },
        ]
      },

      {
        style: "columnHeader",
        columns: [
          { text: "CONTACT: ", style: "textHeader" },
          { text: printagentcon, style: "textHeader" },
          { text: "CONTACT: ", style: "textHeader" },
          { text: printnotifypartycon, style: "textHeader" },
        ]
      },

      { text: "SHIPMENT INFORMATION: ", style: "textBoldHeader" },

      {
        style: "columnHeader",
        columns: [
          { text: "POL/POD: ", style: "textHeader" },
          { text: printPOL_POD, style: "textHeader" },
          { text: "ETA POL: ", style: "textHeader" },
          { text: printetdPOL, style: "textHeader" },
        ]
      },

      {
        style: "columnHeader",
        columns: [
          { text: "COMMODITY: ", style: "textHeader" },
          {
            text: printcommodity,
            style: "textHeader",
            margin: [0, 0, 0, 7],
            font: 'khmerFont'
          },
          { text: "ETA POD: ", style: "textHeader" },
          { text: printetaPOD, style: "textHeader" },
        ]
      },

      {
        style: "columnHeader",
        columns: [
          { text: "CARRIER: ", style: "textHeader", },
          { text: carrier, style: "textHeader" },
          { text: "ETA DESTINATION: ", style: "textHeader" },
          { text: printetaDestination, style: "textHeader" },
        ]
      },
      {
        style: "columnHeader",
        columns: [
          { text: "FREE DEM/DET: ", style: "textHeader", },
          { text: printdem_det, style: "textHeader" },
          { text: mblHeader, style: "textHeader" },
          {
            text: mblValue,
            style: "textHeader",
            // font: 'khmerFont'
          }
        ]
      },
      {
        style: "columnHeader",
        columns: [
          { text: "BUY DUTY & TAX: ", style: "textHeader" },
        ]
      },

      {
        columns: [
          {
            width: '25%',
            stack: [
              this.checkbox('Yes', booking.isBuyDutyTax),
              this.checkbox('No', !booking.isBuyDutyTax)
            ]
          },
          booking.isBuyDutyTax ? {
            width: '20%',
            columns: [
              this.checkbox('CKSN', booking.isBuyDutyTaxType),
              this.checkbox('Customer', !booking.isBuyDutyTaxType)
            ],
            alignment: 'justify',
          } : {}
        ]
      },

      {
        margin: [0, 1, 0, 1],
        table: {
          widths: [12, "*", 25, 25, 35, 30, 36, 35, 35, 35, 80, 55],
          body: bodyDataContainer
        },
        layout: 'noBorders'
      },

      { text: "CLEARANCE & DELIVERY ARRANGEMENT: ", style: "textBoldHeader" },

      {
        style: "columnHeader",
        columns: [
          { text: "PERMIT BY: ", style: "textHeader" },
          { text: printpermitBy, style: "textHeader" },
          { text: "PERMIT RELEASE DATE: ", style: "textHeader" },
          { text: printdocRLSDate, style: "textHeader" },
        ]
      },
      {
        style: "columnHeader",
        columns: [
          { text: "DOCUMENT SUBMIT: ", style: "textHeader" },
          { text: printDocsubmit, style: "textHeader" },
          { text: "DOCUMENT TO BROKER: ", style: "textHeader" },
          { text: printdocToBroker, style: "textHeader" },
        ]
      },

      {
        text: "REMARK: ",
        style: "textBoldHeader"
      },
      {
        text: bookingRemark,
        fontSize: 7,
        margin: [0, 0, 0, 1],
        font: 'khmerFont'
      }
    ];

    var dd = {
      //file print info
      info: {
        title: fileName
      },
      pageSize: 'A4',
      pageOrientation: 'portrait',
      pageMargins: [20, 20],
      content: content,
      images: this.imageVars,

      styles: {
        title: {
          fontSize: 11,
          bold: true,
          margin: [115, 20, 0, 0]
        },
        textHeader: {
          fontSize: 7,
          margin: [0, 0, 0, 7],
          width: '25%'
        },
        textBoldHeader: {
          bold: true,
          decoration: 'underline',
          fontSize: 8,
          margin: [0, 5, 0, 5]
        },
        tableHeader: {
          bold: true,
          fontSize: 7,
          margin: [0, 0, 0, 1]
        },
        textBody: {
          fontSize: 7,
          margin: [0, 0, 0, 1]
        },
      },

      defaultStyle: {
        fontSize: 9,
        lineHeight: 1,
        color: '#000',
        font: 'Roboto',
      },
    }

    // download and print page
    if (booking.isDownload) {
      pdfMake.createPdf(dd).download(dd.info.title + '.pdf');
    } else {
      pdfMake.createPdf(dd).print();
    }
  }

  // =====================Print Expense Request Page=============
  async onPrintExpense(expenseRequest: ExpenseOperationModulRequest, index: number) {
    let baseUrl = window.location.origin;

    //font
    (<any>pdfMake).fonts = {
      khmerFont: {
        normal: baseUrl + '/assets/fonts/Hanuman-Regular.ttf',
        bold: baseUrl + '/assets/fonts/Hanuman-Bold.ttf',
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
        bold: baseUrl + '/assets/fonts/Roboto-Bold.ttf'
      }
    };

    let title = expenseRequest.savetemplate;
    let revision = expenseRequest.numOfReject > 0 ? expenseRequest.numOfReject : "";
    let expenseStatusID = expenseRequest.expenseStatusID;
    let confirmedBy = expenseRequest.approveby != undefined ? expenseRequest.approveby.lastName.toUpperCase() + " " + expenseRequest.approveby.firstName[0].toUpperCase() + expenseRequest.approveby.firstName.substr(1).toLowerCase() : undefined;
    let approval = ((expenseStatusID == this.expStatusApproveID || expenseStatusID == this.expStatusCompleteID) && confirmedBy != undefined) ? "Approved" : "";
    let customer = expenseRequest.booking != null ? expenseRequest.booking.customer ? expenseRequest.booking.customer.name.toUpperCase() : "N/A" : "N/A";
    let shipper = expenseRequest.booking != null ? expenseRequest.booking.shipperExporterSeller != null ? expenseRequest.booking.shipperExporterSeller.name : "N/A" : "N/A";
    let consignee = expenseRequest.booking != undefined ? expenseRequest.booking.consignee != null ? expenseRequest.booking.consignee.name : "N/A" : "N/A";
    let userName = expenseRequest.ckoperation != undefined ? expenseRequest.ckoperation.lastName.toUpperCase() + " " + expenseRequest.ckoperation.firstName[0].toUpperCase() + expenseRequest.ckoperation.firstName.substr(1).toLowerCase() : '';
    let requester_name = expenseRequest.operation ? expenseRequest.operation.lastName.toUpperCase() + " " + expenseRequest.operation.firstName[0].toUpperCase() + expenseRequest.operation.firstName.substr(1).toLowerCase() : "N/A";
    let confirmedDate = this.datePip.formatdate(expenseRequest.approve_date, 'dd-MMM-yyyy')
    let clearancedate = expenseRequest.clearanceDate != undefined ? this.datePip.formatdate(expenseRequest.clearanceDate, 'dd-MMM-yyyy') : 'N/A';
    let clearance_date = expenseRequest.clearanceDate != undefined ? this.datePip.formatdate(expenseRequest.clearanceDate, 'dd-MMM-yy') : 'N/A';
    let submitdate = expenseRequest.submitDate != undefined ? this.datePip.formatdate(expenseRequest.submitDate, 'dd-MMM-yyyy') : 'N/A';
    let fileName = expenseRequest.CKSNFile + " - " + clearance_date + " - " + requester_name + " - " + confirmedBy + " - " + customer;

    let bodyDataExpense = [
      [
        { text: "No", style: "tableHeader" },
        { text: "PRODUCT/SERVICE", style: "tableHeader" },
        { text: "DESCRIPTION", style: "tableHeader" },
        { text: "QTY", style: "tableHeader" },
        { text: "COST", style: "tableHeader" },
        { text: "Amount", style: "tableHeader" },
      ],
    ];

    let totalExpenseAmount = 0;
    expenseRequest.expensetemplate.forEach(ele => {
      totalExpenseAmount = totalExpenseAmount + (Number(ele.quantity) * Number(ele.Cost));
    })

    let totalAmount = totalExpenseAmount.toLocaleString('en-US');
    let expenseFooter: any = [
      { text: "", style: "textBody", border: [false, true, false, false] },
      { text: "", style: "textBody", border: [false, true, false, false] },
      { text: "", style: "textBody", border: [false, true, false, false] },
      { text: "", style: "textBody", border: [false, true, false, false] },
      {
        text: "Total Amount",
        alignment: "center",
        style: "textBody",
        bold: true,
      },
      {
        alignment: 'justify',
        style: "textBody",
        bold: true,
        columns: [
          {
            alignment: "left",
            text: '$'
          },
          {
            alignment: "right",
            text: totalAmount
          }
        ]
      },
    ];

    let num = 0;
    expenseRequest.expensetemplate.forEach(ex => {
      let expensseAmount = (ex.quantity * ex.Cost).toLocaleString('en-US');
      let cost = (ex.Cost).toLocaleString('en-US');
      num = num + 1;
      let khmerName = ex.serviceops.Kh_name;
      let engName = ex.serviceops.En_name;

      let expenseItem: any = [
        {
          text: num,
          style: "textBody",
          alignment: "center",
        },
        {
          text: [
            { text: khmerName, style: "textBody", font: 'khmerFont' },
            { text: " - ", style: "textBody" },
            {
              text: engName,
              style: "textBody",
            }
          ]
        },
        {
          text: ex.Description,
          style: "textBody",
          font: 'khmerFont'
        },
        {
          text: ex.quantity,
          style: "textBody",
          alignment: "center",
        },
        {
          alignment: 'justify',
          style: "textBody",

          columns: [
            {
              alignment: "left",
              text: '$'
            },
            {
              alignment: "right",
              text: cost
            }
          ]
        },
        {
          alignment: 'justify',
          style: "textBody",

          columns: [
            {
              alignment: "left",
              text: '$'
            },
            {
              alignment: "right",
              text: expensseAmount
            }
          ]
        },
      ]

      bodyDataExpense.push(expenseItem)

    })
    bodyDataExpense.push(expenseFooter)

    var printPageLayout = {
      content: [
        // text header
        { text: title, style: "title" },

        {
          style: "columnHeader",
          columns: [
            {
              alignment: "left",
              stack: [
                {
                  text: [
                    { text: "CKSNFile: " },
                    { text: expenseRequest.CKSNFile, bold: true }
                  ],
                  style: "textHeader"
                },

                !expenseRequest.isCustomer ? { text: "Customer: " + customer, style: "textHeader" } : {},
                { text: "Consignee: " + consignee, style: "textHeader" },
                { text: "Shipper: " + shipper, style: "textHeader" },
              ]
            },

            {
              alignment: "right",
              stack: [
                { text: "Clearance Date: " + clearancedate, style: "textHeader" },
                { text: "Submit Date: " + submitdate, style: "textHeader" },
                { text: expenseRequest.numOfReject > 0 ? "Revision: " + revision : "", style: "textHeader" },
              ]
            },
          ]
        },

        {
          text: "Memo: " + expenseRequest.memo,
          style: "textHeader"
        },

        // table content
        {
          margin: [0, 10, 0, 0],
          table: {
            widths: [15, 220, 120, 20, 67, 67],
            body: bodyDataExpense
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

        {
          text: "OPS: " + userName,
          fontSize: 7,
          margin: [0, -12, 0, 0],
        },

        {
          margin: [0, 15, 0, 0],
          columns: [
            {
              alignment: "left",
              stack: []
            },
            {
              alignment: "right",
              margin: [130, 0, 0, 0],
              stack: [
                { text: approval, style: "approveStatus" },
                { text: confirmedBy, style: "approveStatus" },
                { text: confirmedDate, style: "approveStatus" },
              ]
            },
          ]
        }

      ],

      styles: {
        header: {
          fontSize: 16,
          bold: true,
          margin: [20, 20, 0, 0], // [left, top, right, bottom]
        },
        title: {
          fontSize: 10,
          bold: true,
          alignment: "center",
          margin: [0, 2, 0, 10],
          font: 'khmerFont'
        },
        columnHeader: {
          fontSize: 9,
          columnGap: 15,
        },
        textHeader: {
          fontSize: 8,
          margin: [0, 0, 0, 5],
        },
        tableHeader: {
          bold: true,
          fontSize: 8,
          alignment: "center",
          margin: [0, 0, 0, 2],
        },
        textBody: {
          fontSize: 8,
          margin: [0, 2, 0, 2],
        },
        approveStatus: {
          fontSize: 8,
          margin: [0, 2, 0, 0],
          alignment: "center",
          bold: true,
        },

      },

      info: {
        title: fileName,
        // author: 'john doe',
        // subject: 'subject of document',
        // keywords: 'keywords for document',
      },
      pageSize: 'A4',
      pageOrientation: 'portrait',
      pageMargins: [20, 30],
      defaultStyle: {
        fontSize: 9,
        lineHeight: 1,
        color: '#000',
        font: 'Roboto',
      },

    }

    // check is download or print expense
    if (expenseRequest.isDownload) {
      await this.simulatePdfGenerationExpense(printPageLayout, index);
      return this.completedDownloads;

    } else {
      pdfMake.createPdf(printPageLayout).print();
    }
  }

  // download expense request
  // async onDownloadExpense(expenseRequest: ExpenseOperationModulRequest, index: number): Promise<any> {
  //   //font
  //   (<any>pdfMake).fonts = {
  //     khmerFont: {
  //       normal: this.baseUrl + '/assets/fonts/Hanuman-Regular.ttf',
  //       bold: this.baseUrl + '/assets/fonts/Hanuman-Bold.ttf',
  //     },
  //     Quicksand: {
  //       normal: this.baseUrl + '/assets/fonts/Quicksand-Regular.ttf',
  //       bold: this.baseUrl + '/assets/fonts/Quicksand-Bold.ttf',
  //     },
  //     Noto: {
  //       normal: this.baseUrl + '/assets/fonts/NotoSansSC-Regular.otf',
  //     },
  //     Roboto: {
  //       normal: this.baseUrl + '/assets/fonts/Roboto-Regular.ttf',
  //       bold: this.baseUrl + '/assets/fonts/Roboto-Bold.ttf'
  //     }
  //   };

  //   let title = expenseRequest.savetemplate
  //   let revision = expenseRequest.numOfReject > 0 ? expenseRequest.numOfReject : "";
  //   let expenseStatusID = expenseRequest.expenseStatusID;
  //   let confirmedBy = expenseRequest.approveby != undefined ? expenseRequest.approveby.lastName.toUpperCase() + " " + expenseRequest.approveby.firstName[0].toUpperCase() + expenseRequest.approveby.firstName.substr(1).toLowerCase() : undefined;
  //   let approval = ((expenseStatusID == this.expStatusApproveID || expenseStatusID == this.expStatusCompleteID) && confirmedBy != undefined) ? "Approved" : "";
  //   let customer = expenseRequest.booking != null ? expenseRequest.booking.customer.name.toUpperCase() : "N/A";
  //   let shipper = expenseRequest.booking != null ? expenseRequest.booking.shipperExporterSeller != null ? expenseRequest.booking.shipperExporterSeller.name : "N/A" : "N/A";
  //   let consignee = expenseRequest.booking != undefined ? expenseRequest.booking.consignee != null ? expenseRequest.booking.consignee.name : "N/A" : "N/A";
  //   let userName = expenseRequest.ckoperation != undefined ? expenseRequest.ckoperation.lastName.toUpperCase() + " " + expenseRequest.ckoperation.firstName[0].toUpperCase() + expenseRequest.ckoperation.firstName.substr(1).toLowerCase() : '';
  //   let requester_name = expenseRequest.operation ? expenseRequest.operation.lastName.toUpperCase() + " " + expenseRequest.operation.firstName[0].toUpperCase() + expenseRequest.operation.firstName.substr(1).toLowerCase() : "N/A";
  //   let confirmedDate = this.datePip.formatdate(expenseRequest.approve_date, 'dd-MMM-yyyy')
  //   let clearancedate = expenseRequest.clearanceDate != undefined ? this.datePip.formatdate(expenseRequest.clearanceDate, 'dd-MMM-yyyy') : 'N/A';
  //   let clearance_date = expenseRequest.clearanceDate != undefined ? this.datePip.formatdate(expenseRequest.clearanceDate, 'dd-MMM-yy') : 'N/A';
  //   let submitdate = expenseRequest.submitDate != undefined ? this.datePip.formatdate(expenseRequest.submitDate, 'dd-MMM-yyyy') : 'N/A';
  //   let fileName = expenseRequest.CKSNFile + " - " + clearance_date + " - " + requester_name + " - " + confirmedBy + " - " + customer;

  //   let bodyDataExpense = [
  //     [
  //       { text: "No", style: "tableHeader" },
  //       { text: "PRODUCT/SERVICE", style: "tableHeader" },
  //       { text: "DESCRIPTION", style: "tableHeader" },
  //       { text: "QTY", style: "tableHeader" },
  //       { text: "COST", style: "tableHeader" },
  //       { text: "Amount", style: "tableHeader" },
  //     ],
  //   ];

  //   let totalExpenseAmount = 0;
  //   expenseRequest.expensetemplate.forEach(ele => {
  //     totalExpenseAmount = totalExpenseAmount + (Number(ele.quantity) * Number(ele.Cost));
  //   })

  //   let totalAmount = totalExpenseAmount.toLocaleString('en-US');
  //   let expenseFooter: any = [
  //     { text: "", style: "textBody", border: [false, true, false, false] },
  //     { text: "", style: "textBody", border: [false, true, false, false] },
  //     { text: "", style: "textBody", border: [false, true, false, false] },
  //     { text: "", style: "textBody", border: [false, true, false, false] },
  //     {
  //       text: "Total Amount",
  //       alignment: "center",
  //       style: "textBody",
  //       bold: true,
  //     },
  //     {
  //       alignment: 'justify',
  //       style: "textBody",
  //       bold: true,
  //       columns: [
  //         {
  //           alignment: "left",
  //           text: '$'
  //         },
  //         {
  //           alignment: "right",
  //           text: totalAmount
  //         }
  //       ]
  //     },
  //   ];

  //   let num = 0;
  //   expenseRequest.expensetemplate.forEach(ex => {
  //     let expensseAmount = (ex.quantity * ex.Cost).toLocaleString('en-US');
  //     let cost = (ex.Cost).toLocaleString('en-US');
  //     num = num + 1
  //     let khmerName = ex.serviceops.Kh_name
  //     let engName = ex.serviceops.En_name

  //     let expenseItem: any = [
  //       {
  //         text: num,
  //         style: "textBody",
  //         alignment: "center",
  //       },
  //       {
  //         text: [
  //           { text: khmerName, style: "textBody", font: 'khmerFont' },
  //           { text: " - ", style: "textBody" },
  //           {
  //             text: engName,
  //             style: "textBody",
  //           }
  //         ]
  //       },
  //       {
  //         text: ex.Description,
  //         style: "textBody",
  //         font: 'khmerFont'
  //       },
  //       {
  //         text: ex.quantity,
  //         style: "textBody",
  //         alignment: "center",
  //       },
  //       {
  //         alignment: 'justify',
  //         style: "textBody",

  //         columns: [
  //           {
  //             alignment: "left",
  //             text: '$'
  //           },
  //           {
  //             alignment: "right",
  //             text: cost
  //           }
  //         ]
  //       },
  //       {
  //         alignment: 'justify',
  //         style: "textBody",

  //         columns: [
  //           {
  //             alignment: "left",
  //             text: '$'
  //           },
  //           {
  //             alignment: "right",
  //             text: expensseAmount
  //           }
  //         ]
  //       },
  //     ]

  //     bodyDataExpense.push(expenseItem)

  //   })
  //   bodyDataExpense.push(expenseFooter)

  //   var doc = {
  //     content: [
  //       // text header
  //       { text: title, style: "title" },

  //       {
  //         style: "columnHeader",
  //         columns: [
  //           {
  //             alignment: "left",
  //             stack: [
  //               {
  //                 text: [
  //                   { text: "CKSNFile: " },
  //                   { text: expenseRequest.CKSNFile, bold: true }
  //                 ],
  //                 style: "textHeader"
  //               },

  //               { text: "Customer: " + customer, style: "textHeader", },
  //               { text: "Consignee: " + consignee, style: "textHeader", },
  //               { text: "Shipper: " + shipper, style: "textHeader", },
  //             ]
  //           },

  //           {
  //             alignment: "right",
  //             stack: [
  //               { text: "Clearance Date: " + clearancedate, style: "textHeader" },
  //               { text: "Submit Date: " + submitdate, style: "textHeader" },
  //               { text: expenseRequest.numOfReject > 0 ? "Revision: " + revision : "", style: "textHeader" },
  //             ]
  //           },
  //         ]
  //       },

  //       {
  //         text: "Memo: " + expenseRequest.memo,
  //         style: "textHeader"
  //       },

  //       // table content
  //       {
  //         margin: [0, 10, 0, 0],
  //         table: {
  //           widths: [15, 220, 120, 20, 67, 67],
  //           body: bodyDataExpense
  //         },
  //         layout: {
  //           hLineWidth: function () {
  //             return 0.1;
  //           },
  //           vLineWidth: function () {
  //             return 0.1;
  //           }
  //         }
  //       },

  //       {
  //         text: "OPS: " + userName,
  //         fontSize: 7,
  //         margin: [0, -12, 0, 0],
  //       },

  //       {
  //         margin: [0, 15, 0, 0],
  //         columns: [
  //           {
  //             alignment: "left",
  //             stack: []
  //           },
  //           {
  //             alignment: "right",
  //             margin: [130, 0, 0, 0],
  //             stack: [
  //               { text: approval, style: "approveStatus" },
  //               { text: confirmedBy, style: "approveStatus" },
  //               { text: confirmedDate, style: "approveStatus" },
  //             ]
  //           },
  //         ]
  //       }

  //     ],

  //     styles: {
  //       header: {
  //         fontSize: 16,
  //         bold: true,
  //         margin: [20, 20, 0, 0], // [left, top, right, bottom]
  //       },
  //       title: {
  //         fontSize: 12,
  //         bold: true,
  //         alignment: "center",
  //         margin: [0, 2, 0, 10],
  //         font: 'khmerFont'
  //       },
  //       columnHeader: {
  //         fontSize: 9,
  //         columnGap: 15,
  //       },
  //       textHeader: {
  //         fontSize: 8,
  //         margin: [0, 0, 0, 5],
  //       },
  //       tableHeader: {
  //         bold: true,
  //         fontSize: 8,
  //         alignment: "center",
  //         margin: [0, 0, 0, 2],
  //       },
  //       textBody: {
  //         fontSize: 8,
  //         margin: [0, 2, 0, 2],
  //       },
  //       approveStatus: {
  //         fontSize: 8,
  //         margin: [0, 2, 0, 0],
  //         alignment: "center",
  //         bold: true,
  //       },

  //     },

  //     info: {
  //       title: fileName,
  //       // author: 'john doe',
  //       // subject: 'subject of document',
  //       // keywords: 'keywords for document',
  //     },
  //     pageSize: 'A4',
  //     pageOrientation: 'portrait',
  //     pageMargins: [20, 30],
  //     defaultStyle: {
  //       fontSize: 9,
  //       lineHeight: 1,
  //       color: '#000',
  //       font: 'Roboto',
  //     }
  //   }

  //   await this.simulatePdfGenerationExpense(doc, index);
  //   return this.completedDownloads;
  // }

  // Simulate a delay for PDF generation and downloading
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

  // Reset Complete Number
  onResetCompletedDownload() {
    this.completedDownloads = 0;
  }

  // =====================Print THC Request Page=====================
  async onPrintThcRequest(thcRequest: ThcRequestModuleRequest) {
    let titleHeader = "CKSN International Transport Co., Ltd";
    let title = "Payment Request Form";
    let image = await this.getBase64ImageFromURL("../../assets/img/CKSN.png");
    let baseUrl = window.location.origin;
    //font
    (<any>pdfMake).fonts = {
      khmerFont: {
        normal: baseUrl + '/assets/fonts/Hanuman-Regular.ttf',
        bold: baseUrl + '/assets/fonts/Hanuman-Bold.ttf',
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
        bold: baseUrl + '/assets/fonts/Roboto-Bold.ttf'
      }
    };

    let dateRequest = thcRequest.datRequest != null ? this.datePip.formatdate(thcRequest.datRequest, "dd-MMM-yyyy") : "N/A"
    let customer = thcRequest.booking.customer.name != null ? thcRequest.booking.customer.name : "N/A"
    let consignee = thcRequest.booking.consignee != null ? thcRequest.booking.consignee.name != null ? thcRequest.booking.consignee.name : "N/A" : "N/A";
    let shipper = thcRequest.booking.shipperExporterSeller != null ? thcRequest.booking.shipperExporterSeller.name != null ? thcRequest.booking.shipperExporterSeller.name : "N/A" : "N/A";
    let carrier = thcRequest.booking.carrier != null ? thcRequest.booking.carrier.name : "N/A";
    let commodity = thcRequest.booking.commodity != null ? thcRequest.booking.commodity : "N/A";
    let etaPOD = thcRequest.booking.etaPOD != null ? this.datePip.formatdate(thcRequest.booking.etaPOD, 'dd-MMM-yyyy') : "N/A";
    let etdPOL = thcRequest.booking.etdPOL != null ? this.datePip.formatdate(thcRequest.booking.etdPOL, 'dd-MMM-yyyy') : "N/A";
    let portPol = thcRequest.booking.pol != null ? thcRequest.booking.pol.port : "N/A";
    let portPod = thcRequest.booking.pod != null ? thcRequest.booking.pod.port : "N/A";
    let shippingMode = thcRequest.booking.mode != null ? thcRequest.booking.mode.value : "N/A";
    let mbl = thcRequest.booking.mbl != null ? thcRequest.booking.mbl : "N/A";
    let hbl = thcRequest.booking.hbl != null ? thcRequest.booking.hbl : "N/A";
    let userName = thcRequest.user != null ? thcRequest.user.lastName.toUpperCase() + " " + thcRequest.user.firstName[0].toUpperCase() + thcRequest.user.firstName.substr(1).toLowerCase() : "";
    let department = thcRequest.user.group != null ? thcRequest.user.group.department.name : ""
    let remark = thcRequest.remark;
    let bookingNo = thcRequest.booking.bookingNumber ? thcRequest.booking.bookingNumber : "N/A";
    let mode_type = thcRequest.booking.mode ? thcRequest.booking.mode.type : "";

    // check shipping mode
    this.checkMode = shippingMode == this.land_air_export || shippingMode == this.air_export ? true : false;

    let bodyDataCarrier = [
      [
        { text: "No", style: "tableHeader" },
        { text: "Description", style: "tableHeader" },
        { text: "Quality", style: "tableHeader" },
        { text: "Cost", style: "tableHeader" },
        { text: "Amount", style: "tableHeader" },
      ],
    ];

    let totalConAmount = 0
    thcRequest.thcRequestcontainer.forEach(ele => {
      totalConAmount = totalConAmount + (Number(ele.quantity) * Number(ele.amount))
    })

    let totalCarrAmount = 0;
    thcRequest.thcRequestcarrier.forEach(ele => {
      totalCarrAmount = totalCarrAmount + (Number(ele.quantity) * Number(ele.amount))
    })

    // Get Total amount of thc
    let totalAmount = 0;
    totalAmount = totalConAmount + totalCarrAmount

    let totalCarrThcAmount = totalCarrAmount.toLocaleString('en-US');
    let CarrFooter: any = [
      { text: "", style: "textBody", alignment: "center" },
      { text: "", style: "textBody", },
      { text: "", style: "textBody", alignment: "center" },
      { text: "TOTAL", style: "textBody", alignment: "center", bold: true },
      {
        alignment: 'justify',
        style: "textBody",
        bold: true,
        columns: [
          {
            alignment: "left",
            text: '$'
          },
          {
            alignment: "right",
            text: totalCarrThcAmount
          }
        ]
      }
    ];

    let number = 0
    thcRequest.thcRequestcarrier.forEach(carr => {
      number++
      let carrAmount = carr.amount.toLocaleString('en-US');
      let totalCarrAmount = (carr.quantity * carr.amount).toLocaleString('en-US');

      let carrItem: any = [
        { text: number, style: "textBody", alignment: "center" },
        { text: carr.serviceItem ? carr.serviceItem.serviceName : carr.description?.value, style: "textBody", },
        { text: carr.quantity, style: "textBody", alignment: "center" },
        {
          alignment: 'justify',
          style: "textBody",
          columns: [
            {
              alignment: "left",
              text: '$'
            },
            {
              alignment: "right",
              text: carrAmount
            }
          ]
        },
        {
          alignment: 'justify',
          style: "textBody",
          columns: [
            {
              alignment: "left",
              text: '$'
            },
            {
              alignment: "right",
              text: totalCarrAmount
            }
          ]
        }

      ]

      bodyDataCarrier.push(carrItem)

    });

    bodyDataCarrier.push(CarrFooter)

    let totalConThcAmount = totalConAmount.toLocaleString('en-US');
    let totalThcAmount = totalAmount.toLocaleString('en-US');
    let bodyDataContainer = [
      [
        { text: "No", style: "tableHeader" },
        { text: "Description", style: "tableHeader" },
        { text: "Quality", style: "tableHeader" },
        { text: "Size", style: "tableHeader" },
        { text: "Cost", style: "tableHeader" },
        { text: "Amount", style: "tableHeader" },
      ],
    ]

    let thcContainerFooter1: any = [
      { text: "", style: "textBody" },
      { text: "", style: "textBody" },
      { text: "", style: "textBody" },
      { text: "", style: "textBody" },
      { text: "TOTAL", alignment: "center", style: "textBody", bold: true },
      {
        alignment: 'justify',
        style: "textBody",
        bold: true,
        columns: [
          {
            alignment: "left",
            text: '$'
          },
          {
            alignment: "right",
            text: totalConThcAmount
          }
        ]
      },
    ]

    let thcContainerFooter2: any = [
      { text: "", style: "textBody", border: [false, true, false, false] },
      { text: "", style: "textBody", border: [false, true, false, false] },
      { text: "", style: "textBody", border: [false, true, false, false] },
      { text: "", style: "textBody", border: [false, true, false, false] },
      { text: "TOTAL AMOUNT", alignment: "center", style: "textBody", bold: true },
      {
        alignment: 'justify',
        style: "textBody",
        bold: true,
        columns: [
          {
            alignment: "left",
            text: '$'
          },
          {
            alignment: "right",
            text: totalThcAmount
          }
        ]
      },
    ];

    let num = 0;
    thcRequest.thcRequestcontainer.forEach(con => {
      let containerThcAmount = (con.quantity * con.amount).toLocaleString('en-US');
      let cost = con.amount.toLocaleString('en-US');
      num = num + 1

      let containerItem: any = [
        { text: num, style: "textBody", alignment: "center" },
        { text: 'Deposit Container', style: "textBody", },
        { text: con.quantity, style: "textBody", alignment: "center" },
        { text: con.containerSize, style: "textBody", alignment: "center" },
        {
          alignment: 'justify',
          style: "textBody",
          columns: [
            {
              alignment: "left",
              text: '$'
            },
            {
              alignment: "right",
              text: cost
            }
          ]
        },
        {
          alignment: 'justify',
          style: "textBody",
          columns: [
            {
              alignment: "left",
              text: '$'
            },
            {
              alignment: "right",
              text: containerThcAmount
            }
          ]
        },
      ]

      bodyDataContainer.push(containerItem)

    })

    bodyDataContainer.push(thcContainerFooter1, thcContainerFooter2);

    var printPageLayout = {
      content: [
        // text header
        {
          alignment: 'justify',
          columns: [
            {
              image: image,
              width: 100,
            },
            {
              text: titleHeader, style: 'header'
            }
          ]
        },

        { text: title, style: 'title' },

        {
          style: "columnHeader",
          columns: [
            {
              stack: [
                {
                  text: [
                    { text: "Date Request: ", style: "textHeader", },
                    { text: dateRequest, fontSize: 7 },
                  ],
                  margin: [0, 0, 0, 5]
                },

                {
                  text: [
                    { text: "Customer: ", style: "textHeader", },
                    { text: customer, fontSize: 7 },
                  ],
                  margin: [0, 0, 0, 5]
                },

                {
                  text: [
                    { text: "Consignee: ", style: "textHeader" },
                    { text: consignee, fontSize: 7 }
                  ],
                  margin: [0, 0, 0, 5]
                },

                {
                  text: [
                    { text: "Shipper: ", style: "textHeader" },
                    { text: shipper, fontSize: 7 },
                  ],
                  margin: [0, 0, 0, 5]
                },

                {
                  text: [
                    { text: "Staff name: ", style: "textHeader", },
                    { text: userName, fontSize: 7 },
                  ],
                  margin: [0, 0, 0, 5]
                }
              ]
            },

            {
              stack: [
                {
                  text: [
                    { text: "Carrier: ", style: "textHeader" },
                    { text: carrier, fontSize: 7 },
                  ],
                  margin: [0, 0, 0, 5]
                },
                {
                  text: [
                    { text: "POL: ", style: "textHeader" },
                    { text: portPol, fontSize: 7 },
                  ],
                  margin: [0, 0, 0, 5]
                },
                {
                  text: [
                    { text: "POD: ", style: "textHeader" },
                    { text: portPod, fontSize: 7 },
                  ],
                  margin: [0, 0, 0, 5]
                },
                {
                  text: [
                    { text: "Shipping Mode: ", style: "textHeader" },
                    { text: shippingMode, fontSize: 7 },
                  ],
                  margin: [0, 0, 0, 5]
                },
                {
                  text: [
                    { text: "Department: ", style: "textHeader" },
                    { text: department, fontSize: 7 }
                  ],
                  margin: [0, 0, 0, 5]
                },
              ]
            },

            {
              stack: [
                {
                  text: [
                    { text: "File#: ", style: "textHeader", bold: true },
                    { text: thcRequest.CKSNFile, fontSize: 7 }
                  ],
                  margin: [0, 0, 0, 5]
                },

                mode_type == "Import" ? {
                  text: [
                    { text: "MBL: ", style: "textHeader" },
                    { text: mbl, fontSize: 7 }
                  ],
                  margin: [0, 0, 0, 5]
                } : {},

                mode_type == "Export" && this.checkMode ? {
                  text: [
                    { text: "MBL: ", style: "textHeader" },
                    { text: mbl, fontSize: 7 }
                  ],
                  margin: [0, 0, 0, 5]
                } : {},
                mode_type == "Export" && this.checkMode ? {
                  text: [
                    { text: "HBL: ", style: "textHeader" },
                    { text: hbl, fontSize: 7 }
                  ],
                  margin: [0, 0, 0, 5]
                } : {},
                mode_type == "Export" && !this.checkMode ? {
                  text: [
                    { text: "Booking No: ", style: "textHeader" },
                    { text: bookingNo, fontSize: 7 }
                  ],
                  margin: [0, 0, 0, 5]
                } : {},

                {
                  text: [
                    { text: "Commodity: ", style: "textHeader" },
                    { text: commodity, fontSize: 7 }
                  ],
                  margin: [0, 0, 0, 5]
                },
                {
                  text: [
                    { text: "ETD POL: ", style: "textHeader" },
                    { text: etdPOL, fontSize: 7 }
                  ],
                  margin: [0, 0, 0, 5]
                },
                {
                  text: [
                    { text: "ETA POD: ", style: "textHeader" },
                    { text: etaPOD, fontSize: 7 }
                  ],
                  margin: [0, 0, 0, 5]
                },
              ]
            },
          ]
        },

        // table content
        {
          style: 'tableCarrier',
          table: {
            widths: [15, 230, 40, 155, 75],
            body: bodyDataCarrier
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
        {
          style: 'tableContainer',
          table: {
            widths: [15, 230, 40, 72, 75, 75],
            body: bodyDataContainer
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

        //Footer
        {
          alignment: 'justify',
          margin: [0, 25, 0, 0], // [left, top, right, bottom]
          columnGap: 100,
          columns: [
            {
              fontSize: 9,
              alignment: "left",
              text: 'Request by: --------------------------------------------------------'
            },
            {
              fontSize: 9,
              alignment: "right",
              text: 'Approval by: --------------------------------------------------------'
            }
          ]
        },

        { text: "Remark: ", bold: true, fontSize: 10, margin: [0, 25, 0, 0] },
        {
          margin: [10, 0, 0, 0],
          columns: [
            {
              text: remark,
              fontSize: 9,
              font: 'khmerFont'
            },
          ]
        }

      ],

      styles: {
        header: {
          fontSize: 16,
          bold: true,
          margin: [20, 20, 0, 0], // [left, top, right, bottom]
        },
        title: {
          fontSize: 14,
          bold: true,
          alignment: "center",
          margin: [0, 0, 15, 13],
        },
        columnHeader: {
          fontSize: 9,
          columnGap: 15,
        },
        textHeader: {
          fontSize: 8,
          margin: [0, 0, 0, 5],
        },
        tableHeader: {
          bold: true,
          fontSize: 9,
          color: 'black',
          alignment: "center",
          margin: [0, 0, 0, 2]
        },
        textBody: {
          fontSize: 9,
          margin: [0, 2, 0, 2]
        },
        tableCarrier: {
          margin: [0, 5, 0, 0]
        },
        tableContainer: {
          margin: [0, 15, 0, 10]
        },
        // remark: {
        //   fontSize: 9,
        //   margin: [0, 5, 0, 0]
        // }
      },

      info: {
        title: thcRequest.CKSNFile,
        // author: 'john doe',
        // subject: 'subject of document',
        // keywords: 'keywords for document',
      },
      pageSize: 'A4',
      pageOrientation: 'portrait',
      pageMargins: [20, 30],
      defaultStyle: {
        fontSize: 9,
        lineHeight: 1,
        color: '#000',
        font: 'Roboto',
      },

    };

    pdfMake.createPdf(printPageLayout).print();
  }

  //======================Print Expense Reqest Template============
  async onPrintExTemplate(expTemplate: ExpenseTemplateModel) {
    let baseUrl = window.location.origin;
    //font
    (<any>pdfMake).fonts = {
      khmerFont: {
        normal: baseUrl + '/assets/fonts/Hanuman-Regular.ttf',
        bold: baseUrl + '/assets/fonts/Hanuman-Bold.ttf',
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
        bold: baseUrl + '/assets/fonts/Roboto-Bold.ttf'
      }
    };

    let bodyDataExpense = [
      [
        { text: "No", style: "tableHeader" },
        { text: "PRODUCT/SERVICE", style: "tableHeader" },
        { text: "DESCRIPTION", style: "tableHeader" },
        { text: "QTY", style: "tableHeader" },
        { text: "COST", style: "tableHeader" },
        { text: "Amount", style: "tableHeader" },
      ],
    ];

    let totalExpenseAmount = 0;
    expTemplate.servicetemplate.forEach(ele => {
      totalExpenseAmount = totalExpenseAmount + (Number(ele.quantity) * Number(ele.Cost));
    })

    let totalAmount = totalExpenseAmount.toLocaleString('en-US');
    let expenseFooter: any = [
      { text: "", style: "textBody", border: [false, true, false, false] },
      { text: "", style: "textBody", border: [false, true, false, false] },
      { text: "", style: "textBody", border: [false, true, false, false] },
      { text: "", style: "textBody", border: [false, true, false, false] },
      {
        text: "Total Amount",
        alignment: "center",
        style: "textBody",
        bold: true,
      },
      {
        alignment: 'justify',
        style: "textBody",
        bold: true,
        columns: [
          {
            alignment: "left",
            text: '$'
          },
          {
            alignment: "right",
            text: totalAmount
          }
        ]
      },
    ];

    let num = 0;
    expTemplate.servicetemplate.forEach(ex => {
      let expensseAmount = (ex.quantity * ex.Cost).toLocaleString('en-US');
      let cost = (ex.Cost).toLocaleString('en-US');
      num = num + 1
      let khmerName = ex.serviceops.Kh_name
      let engName = ex.serviceops.En_name

      let expenseItem: any = [
        {
          text: num,
          style: "textBody",
          alignment: "center",
        },
        {
          text: [
            { text: khmerName, style: "textBody", font: 'khmerFont' },
            { text: " - ", style: "textBody" },
            {
              text: engName,
              style: "textBody",
            }
          ]
        },
        {
          text: ex.Description,
          style: "textBody",
          // alignment: "center",
          font: 'khmerFont'
        },
        {
          text: ex.quantity,
          style: "textBody",
          alignment: "center",
        },
        {
          alignment: 'justify',
          style: "textBody",

          columns: [
            {
              alignment: "left",
              text: '$'
            },
            {
              alignment: "right",
              text: cost
            }
          ]
        },
        {
          alignment: 'justify',
          style: "textBody",

          columns: [
            {
              alignment: "left",
              text: '$'
            },
            {
              alignment: "right",
              text: expensseAmount
            }
          ]
        },
      ]

      bodyDataExpense.push(expenseItem)

    })
    bodyDataExpense.push(expenseFooter)

    var printPageLayout = {
      content: [
        // text header
        { text: expTemplate.title, style: "title" },

        // table content
        {
          margin: [0, 10, 0, 0],
          table: {
            widths: [15, 220, 120, 20, 67, 67],
            body: bodyDataExpense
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
      ],

      styles: {
        header: {
          fontSize: 16,
          bold: true,
          margin: [20, 20, 0, 0], // [left, top, right, bottom]
        },
        title: {
          fontSize: 12,
          bold: true,
          alignment: "center",
          margin: [0, 2, 0, 10],
          font: 'khmerFont'
        },
        columnHeader: {
          fontSize: 9,
          columnGap: 15,
        },
        textHeader: {
          fontSize: 8,
          margin: [0, 0, 0, 5],
        },
        tableHeader: {
          bold: true,
          fontSize: 8,
          alignment: "center",
          margin: [0, 0, 0, 2],
        },
        textBody: {
          fontSize: 8,
          margin: [0, 2, 0, 2],
        },
        approveStatus: {
          fontSize: 7,
          margin: [0, 2, 0, 0],
          alignment: "center",
          bold: true,
        },

      },

      info: {
        title: expTemplate.title,
        // author: 'john doe',
        // subject: 'subject of document',
        // keywords: 'keywords for document',
      },
      pageSize: 'A4',
      pageOrientation: 'portrait',
      pageMargins: [20, 30],
      defaultStyle: {
        fontSize: 9,
        lineHeight: 1,
        color: '#000',
        font: 'Roboto',
      },

    }

    pdfMake.createPdf(printPageLayout).print();
  }

  checkbox(label: string, checked: boolean) {
    return {
      columns: [
        {
          canvas: [
            { type: 'rect', x: 0, y: 0, w: 9, h: 9, lineWidth: 1 },
            ...(checked
              ? [
                // { type: 'line', x1: 2, y1: 6, x2: 5, y2: 10, lineWidth: 1.5 },
                // { type: 'line', x1: 5, y1: 10, x2: 11, y2: 2, lineWidth: 1.5 }
                { type: 'line', x1: 1.5, y1: 5, x2: 3.5, y2: 8, lineWidth: 1 },
                { type: 'line', x1: 3.5, y1: 8, x2: 8, y2: 2, lineWidth: 1 }
              ]
              : [])
          ],
          width: 10
        },
        { text: label, margin: [4, 0, 0, 0], fontSize: 7 }
      ],
      margin: [0, 3, 0, 5]
    };
  }

}
