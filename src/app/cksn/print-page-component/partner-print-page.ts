import { Injectable } from '@angular/core';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as pdfFonts from 'pdfmake/build/vfs_fonts';
import { DecimalPipe } from '@angular/common';
import { PartnerPortalModel } from 'src/app/model/partnerPortal.model';
import { PortalServiceModel } from 'src/app/model/portal_service.model';
import { UserModel } from 'src/app/model/user.model';

// Initialize fonts
(pdfMake as any).vfs = pdfFonts.pdfMake.vfs;

@Injectable({
    providedIn: 'root'
})

export class PartnerPrintPageService {
    baseUrl = window.location.origin;

    constructor(
        private readonly datePip: DateFormatPipe,
        private readonly decimalPipe: DecimalPipe
    ) { }

    onPrintPartnerRequest(partnerRequest: PartnerPortalModel) {

        (<any>pdfMake).fonts = {
            khmerFont: {
                normal: this.baseUrl + '/assets/fonts/Hanuman-Regular.ttf',
                bold: this.baseUrl + '/assets/fonts/Hanuman-Bold.ttf',
            },
            khmerOSbattambang: {
                normal: this.baseUrl + '/assets/fonts/KhmerOSBattambang-Regular.ttf',
                bold: this.baseUrl + '/assets/fonts/KhmerOSBattambang-Bold.ttf',
            },
            Quicksand: {
                normal: this.baseUrl + '/assets/fonts/Quicksand-Regular.ttf',
                bold: this.baseUrl + '/assets/fonts/Quicksand-Bold.ttf',
            },
            Noto: {
                normal: this.baseUrl + '/assets/fonts/NotoSansSC-Regular.otf',
            },
            Roboto: {
                normal: this.baseUrl + '/assets/fonts/Roboto-Regular.ttf',
                bold: this.baseUrl + '/assets/fonts/Roboto-Bold.ttf'
            }
        };

        // variable declaration
        let blank = "N/A";
        let title = partnerRequest.title;
        let confirmedBy = partnerRequest.approveBy ? partnerRequest.approveBy.lastName?.toUpperCase() + " " + partnerRequest.approveBy.firstName[0]?.toUpperCase() + partnerRequest.approveBy.firstName?.substring(1).toLowerCase() : blank;
        let customer = partnerRequest.booking ? partnerRequest.booking.customer?.name.toUpperCase() : blank;
        let shipper = partnerRequest.booking ? partnerRequest.booking.shipperExporterSeller ? partnerRequest.booking.shipperExporterSeller.name : blank : blank;
        let consignee = partnerRequest.booking ? partnerRequest.booking.consignee ? partnerRequest.booking.consignee.name : blank : blank;
        let shipping_mode = partnerRequest.booking.mode ? partnerRequest.booking.mode.value.toUpperCase() : blank;
        let user = this.formatUserName(partnerRequest.user);
        let clearance_date = partnerRequest.clearance_date ? this.datePip.formatdate(partnerRequest.clearance_date, 'dd-MMM-yy') : blank;
        let submit_date = partnerRequest.submit_date ? this.datePip.formatdate(partnerRequest.submit_date, 'dd-MMM-yyyy') : blank;
        let fileName = partnerRequest.CKSNFile + " - " + clearance_date + " - " + user + " - " + confirmedBy + " - " + customer;
        let mbl = partnerRequest.booking ? partnerRequest.booking.mbl ? partnerRequest.booking.mbl : blank : blank;

        // main contents
        let contents: any = [];

        // content header
        let expenseHeader: any = [
            // title
            { text: title, style: "title" },
            {
                columns: [
                    {
                        stack: [
                            {
                                text: [
                                    { text: "CKSNFILE NUMBER: " },
                                    { text: partnerRequest.CKSNFile, bold: true }
                                ],
                                style: "textHeader"
                            },
                            { text: "REFERENCE NUMBER: ", style: "textHeader" },
                            { text: "DECLARATION NO: ", style: "textHeader" },
                            { text: "CUSTOMER: " + customer, style: "textHeader" },
                            { text: "CONSIGNEE: " + consignee, style: "textHeader" },
                            { text: "SHIPPER: " + shipper, style: "textHeader" },
                            { text: "QTY: ", style: "textHeader" }
                        ],
                        alignment: "left",
                        width: 321
                    },
                    {
                        stack: [
                            { text: partnerRequest.rejectNo > 0 ? "Revision: " + partnerRequest.rejectNo : "", style: "textHeader" },
                            { text: "SHIPPING MODE: " + shipping_mode, style: "textHeader" },
                            { text: "CLEARANCE DATE: " + clearance_date, style: "textHeader" },
                            { text: "SUBMIT DATE: " + submit_date, style: "textHeader" },
                            { text: "CTNR#: ", style: "textHeader" },
                            { text: "BL: " + mbl, style: "textHeader" }
                        ],
                        width: 239
                    },
                ],
                fontSize: 7,
                columnGap: 15,
            }
        ]

        //table header in Khmer
        let tableHeaderKh = [
            { text: "លរ", style: "tableHeaderKh" },
            { text: "បរិយាយមុខទំនិញ", style: "tableHeaderKh" },
            { text: "បរិមាណ", style: "tableHeaderKh" },
            { text: "សរុប", style: "tableHeaderKh" }
        ];

        //table header in English
        let tableHeader = [
            { text: "NO", style: "tableHeader" },
            { text: "DESCRIPTION", style: "tableHeader" },
            { text: "QTY", style: "tableHeader" },
            { text: "TOTAL", style: "tableHeader" }
        ];

        let tableContent: any = [];
        tableContent.push(tableHeaderKh, tableHeader);
        let items: any = [];
        let grandTotal: number = 0;

        partnerRequest.portalServiceItem.forEach((ex: PortalServiceModel, index: any) => {
            let totalAmount = Number(ex.quantity) * Number(ex.cost);
            grandTotal = grandTotal + totalAmount;
            let khmerName = ex.serviceOperation.Kh_name;
            let engName = ex.serviceOperation.En_name;

            items.push([
                {
                    text: index + 1,
                    style: "textBody",
                    alignment: "center",
                },
                {
                    text: [
                        { text: khmerName, style: "textBody", font: 'khmerOSbattambang' },
                        { text: " - ", style: "textBody" },
                        {
                            text: engName,
                            style: "textBody",
                        }
                    ]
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
                            text: totalAmount ? this.decimalPipe.transform(totalAmount, '1.2-2') : '0.00',
                        }
                    ]
                }
            ])
        })

        // footer table
        let itemFooter: any = [
            [
                {
                    text: user,
                    colSpan: 2,
                    fontSize: 7,
                    margin: [0, 1],
                    border: [false, true, false, false]
                },
                {
                    text: "",
                    border: [false, true, false, false]
                },
                {
                    text: "Grand Total:",
                    margin: [0, 1],
                    alignment: "right",
                    bold: true,
                    fontSize: 7
                },
                {
                    columns: [
                        {
                            text: '$',
                            margin: [0, 1],
                            alignment: "left",
                            fontSize: 7
                        },
                        {
                            text: grandTotal ? this.decimalPipe.transform(grandTotal, '1.2-2') : '0.00',
                            margin: [0, 1],
                            alignment: "right",
                            fontSize: 7
                        }
                    ],
                    alignment: 'justify',
                    bold: true
                }]
        ];

        if (items.length) {
            contents = [];
            tableContent.push(...items);
        }

        if (itemFooter.length) {
            contents = [];
            tableContent.push(...itemFooter);
        }

        //table content item width
        let tableItems = [
            {
                table: {
                    widths: [15, 305, 65, 140],
                    body: tableContent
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

        //push element to the contents
        contents.push(expenseHeader);
        contents.push([
            {
                text: '  ',
                fontSize: 6,
                margin: [0, 1, 0, 0],
            },
        ]);
        contents.push(tableItems);
        contents.push([
            {
                text: '  ',
                fontSize: 6,
                margin: [0, 1, 0, 0],
            },
        ]);

        //page layout
        var printPageLayout = {
            info: { title: fileName },
            pageSize: 'A4',
            pageOrientation: 'portrait',
            pageMargins: [20, 30],
            content: contents,
            defaultStyle: {
                fontSize: 7,
                lineHeight: 1,
                color: '#000',
                font: 'Roboto',
            },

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
                    margin: [0, 0, 0, 15],
                    font: 'khmerFont'
                },
                textHeader: {
                    fontSize: 7,
                    margin: [0, 2, 0, 2],
                },
                tableHeader: {
                    bold: true,
                    fontSize: 7,
                    alignment: "center",
                    margin: [0, 2, 0, 2],
                },
                tableHeaderKh: {
                    bold: true,
                    fontSize: 7,
                    alignment: "center",
                    margin: [0, 0, 0, 2],
                    font: 'khmerOSbattambang',
                    fillColor: '#CCCCCC',
                },
                textBody: {
                    fontSize: 7,
                    margin: [0, 2, 0, 2],
                },
                approveStatus: {
                    fontSize: 7,
                    margin: [0, 2, 0, 0],
                    alignment: "center",
                    bold: true,
                },
            },
        }

        // check is download or print
        if (partnerRequest.isDownload) {
            pdfMake.createPdf(printPageLayout).download(fileName + '.pdf');
        } else {
            pdfMake.createPdf(printPageLayout).print();
        }
    }

    private formatUserName(user: UserModel): string {
        if (!user || !user.firstName || !user.lastName) return '';

        const last = user.lastName.toUpperCase();
        const first = user.firstName[0].toUpperCase() + user.firstName.substring(1).toLowerCase();
        return `${first} ${last}`;
    }
}