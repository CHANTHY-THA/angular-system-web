import { Injectable } from '@angular/core';
import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { DecimalPipe } from '@angular/common';
import { VoucherModel } from 'src/app/model/voucher.model';
import { VoucherServiceItemModel } from 'src/app/model/voucher_service_item.model';

pdfMake.vfs = pdfFonts.pdfMake.vfs;

@Injectable({
  providedIn: 'root',
})
export class PaymentVoucherPrintService {

  private readonly baseUrl = window.location.origin;
  private readonly logoKey = 'logo';
  private fontsRegistered = false;

  private readonly images = {
    logo: `${this.baseUrl}/assets/img/CKSN.png`
  };

  constructor(
    private readonly datePipe: DateFormatPipe,
    private readonly decimalPipe: DecimalPipe
  ) { }

  printPaymentVoucher(voucher: VoucherModel): void {
    if (!voucher) return;

    this.registerFonts();

    const title = voucher.voucherType?.value ?? '';
    const titleKh = voucher.voucherType?.valueKh ?? '';
    const voucherName = `${title} ${voucher.voucherNo}`;
    const userParts = [voucher.user?.firstName, voucher.user?.lastName].filter(Boolean);
    const userName = userParts.join(' ');

    const content: any[] = [
      this.buildHeader(voucher, title, titleKh),
      { text: ' ', margin: [0, 2] },
      this.buildTable(voucher, userName),
      { text: ' ', margin: [0, 2] },
    ];

    content.push(this.buildSignature());

    if (voucher.remark?.trim()) {
      content.push(this.buildRemark(voucher.remark.trim()));
    }

    const dd: pdfMake.TDocumentDefinitions = {
      info: { title: `Payment Voucher - ${voucher.voucherNo} - ${userName}` },
      pageSize: 'A4',
      pageOrientation: 'portrait',
      pageMargins: [20, 20, 20, 20],
      content,
      images: this.images,
      defaultStyle: {
        font: 'Roboto',
        fontSize: 9,
        lineHeight: 1.2
      }
    };

    voucher.isDownload
      ? pdfMake.createPdf(dd).download(`${voucherName}.pdf`)
      : pdfMake.createPdf(dd).print();
  }

  // =========================
  // FONT SETUP (ONCE)
  // =========================
  private registerFonts(): void {
    if (this.fontsRegistered) return;

    (pdfMake as any).fonts = {
      khmerFont: {
        normal: `${this.baseUrl}/assets/fonts/Hanuman-Regular.ttf`,
        bold: `${this.baseUrl}/assets/fonts/Hanuman-Bold.ttf`,
      },
      Roboto: {
        normal: `${this.baseUrl}/assets/fonts/Roboto-Regular.ttf`,
        bold: `${this.baseUrl}/assets/fonts/Roboto-Bold.ttf`,
        italics: `${this.baseUrl}/assets/fonts/Roboto-Italic.ttf`,
      }
    };

    this.fontsRegistered = true;
  }

  // =========================
  // HEADER
  // =========================
  private buildHeader(voucher: VoucherModel, title: string, titleKh?: string) {
    const titleBlock = {
      stack: [
        titleKh && { text: titleKh, font: 'khmerFont', fontSize: 14 },
        { text: title, fontSize: 14 }
      ].filter(Boolean),
      alignment: 'center',
      bold: true
    };

    return [
      voucher.isLogo
        ? {
          columns: [
            { image: this.logoKey, width: 100, margin: [0, -15, 0, 0] },
            { width: '*', ...titleBlock },
            { width: 100, text: '' }
          ],
          margin: [0, 20, 0, 10]
        }
        : { ...titleBlock, margin: [0, 20, 0, 10] },

      {
        columns: [
          {
            width: '*',
            stack: [
              this.buildPaymentToRow(voucher),
              this.labelValue('ឯកសារយោង ៖', 'Ref :', voucher.VoucherRef, true)
            ]
          },
          {
            width: 140,
            stack: [
              {
                columns: [
                  {
                    stack: [
                      { text: 'លេខប័ណ្ណ ៖ ', font: 'khmerFont' },
                      { text: 'Voucher No : ' },
                    ],
                    width: 'auto',
                  },
                  { text: voucher?.voucherNo ?? '', bold: true, margin: [0, 7], width: '*' }
                ],
                margin: [0, 2, 0, 2]
              },
              {
                columns: [
                  {
                    stack: [
                      { text: 'កាលបរិច្ឆេទ ៖ ', font: 'khmerFont' },
                      { text: 'Date : ' },
                    ],
                    width: 'auto',
                  },
                  {
                    text: this.datePipe.formatdate(voucher?.voucher_date, 'dd-MMM-yy'),
                    margin: [5, 7],
                    width: '*'
                  }
                ],
                margin: [0, 2, 0, 2]
              },
            ]
          }
        ],
        fontSize: 8,
        columnGap: 15
      }
    ];
  }

  // =========================
  // TABLE
  // =========================
  private buildTable(voucher: VoucherModel, userName: string) {
    const header = this.buildTableHeader();
    const { rows, totalDR, totalCR } = this.buildRows(voucher.voucherService ?? []);

    return {
      table: {
        headerRows: 1,
        widths: ['4%', '10%', '18%', '*', '12%', '12%'],
        body: [
          header,
          ...rows,
          this.buildTotalRow(userName, totalDR, totalCR)
        ]
      },
      layout: {
        hLineWidth: () => 0.1,
        vLineWidth: () => 0.1
      }
    };
  }

  private buildTableHeader() {
    return [
      this.th('លរ', 'No'),
      this.th('លេខគណនី', 'Account No'),
      this.th('ឈ្មោះគណនី', 'Account Name'),
      this.th('ការពិពណ៌នា', 'Description'),
      this.th('ឥណពន្ធ', 'DR (USD)'),
      this.th('ឥណទាន', 'CR (USD)')
    ];
  }

  private buildRows(items: VoucherServiceItemModel[]) {
    let totalDR = 0;
    let totalCR = 0;

    const rows = items.map((item, index) => {
      totalDR += item.amount_dr || 0;
      totalCR += item.amount_cr || 0;

      return [
        { text: index + 1, alignment: 'center', fontSize: 8, margin: [0, 2] },
        { text: item.coa?.Coa_code ?? '', alignment: 'center', fontSize: 8, margin: [0, 2] },
        { text: item.coa?.Coa_name ?? '', fontSize: 8, margin: [0, 2] },
        { text: item.description ?? '', fontSize: 8, margin: [0, 2] },
        this.moneyCell(item.amount_dr),
        this.moneyCell(item.amount_cr)
      ];
    });

    return { rows, totalDR, totalCR };
  }

  private buildTotalRow(userName: string, dr: number, cr: number) {
    const noBorder = [false, false, false, false] as [boolean, boolean, boolean, boolean];
    const fillColor = '#cccccc';

    return [
      {
        text: userName,
        colSpan: 3,
        fontSize: 8,
        fillColor,
        valign: 'middle',
        margin: [0, 2]
      },
      { text: '', fillColor },
      { text: '', fillColor },
      {
        stack: [
          { text: 'សរុប', font: 'khmerFont', fontSize: 8 },
          { text: 'TOTAL', fontSize: 8 }
        ],
        alignment: 'center',
        bold: true,
        fillColor,
        margin: [0, 2]
      },
      {
        columns: [
          { text: '$', width: 8 },
          {
            text: this.money(dr),
            width: '*',
            alignment: 'right',
          }
        ],
        fontSize: 8,
        bold: true,
        fillColor,
        valign: 'middle',
        margin: [0, 2]
      },
      {
        columns: [
          { text: '$', width: 8 },
          {
            text: this.money(cr),
            width: '*',
            alignment: 'right',
          }
        ],
        fontSize: 8,
        bold: true,
        fillColor,
        valign: 'middle',
        margin: [0, 2]
      },

      // this.moneyCell(dr, true, fillColor),
      // this.moneyCell(cr, true, fillColor)
    ];
  }

  // =========================
  // SIGNATURE
  // =========================
  private buildSignature() {
    return {
      columns: [
        this.sign('អនុម័តដោយ ៖', 'Approved By'),
        this.sign('ត្រួតពិនិត្យដោយ ៖', 'Reviewed By'),
        this.sign('ពិនិត្យមើលដោយ ៖', 'Checked By'),
        this.sign('រៀបចំដោយ ៖', 'Prepared By'),
        this.sign('ទទួលដោយ ៖', 'Received By')
      ],
      fontSize: 8,
      margin: [0, 10, 0, 0]
    };
  }

  // =========================
  // REMARK
  // =========================
  private buildRemark(remark: string) {
    return {
      stack: [
        { text: 'Remark :', fontSize: 8, bold: true, margin: [0, 70, 0, 2] },
        { text: remark, fontSize: 8 }
      ]
    };
  }

  // =========================
  // HELPERS
  // =========================
  private th(kh: string, en: string) {
    return {
      stack: [
        { text: kh, font: 'khmerFont' },
        { text: en }
      ],
      fontSize: 8,
      alignment: 'center',
      bold: true,
      fillColor: '#d0dbe8',
      margin: [0, 2]
    };
  }

  private buildPaymentToRow(voucher: VoucherModel) {
    const label = {
      stack: [
        { text: 'ការទូទាត់ទៅ ៖', font: 'khmerFont' },
        { text: 'Payment To :' },
      ],
      width: 'auto',
    };

    let names: string[] = [];

    if (voucher.paymentToList?.length) {
      names = voucher.paymentToList
        .map(pt => {
          const c = pt.carrier;
          if (!c) return '';
          return (c.company && c.company !== 'N/A') ? c.company : (c.name ?? '');
        })
        .filter(n => n)
        .map(n => n.toUpperCase());
    } else if (voucher.paymentTo?.company) {
      names = [voucher.paymentTo.company.toUpperCase()];
    }

    const joinedNames = names.length > 1 ? names.join(',\n') : (names[0] ?? '');
    const valueContent = { text: joinedNames, width: '*', margin: [5, names.length > 1 ? 2 : 6] };

    return {
      columns: [label, valueContent],
      margin: [0, 2, 0, 2]
    };
  }

  private labelValue(kh: string, en: string, value?: string, bold?: boolean) {
    return {
      columns: [
        {
          stack: [
            { text: kh, font: 'khmerFont' },
            { text: en },
          ],
          width: 'auto',
        },
        { text: value ?? '', bold: bold, margin: [5, 6], width: '*' }
      ],
      margin: [0, 2, 0, 2]
    };
  }

  private sign(kh: string, en: string) {
    return {
      stack: [
        { text: kh, font: 'khmerFont' },
        { text: en }
      ],
      alignment: 'center'
    };
  }

  private moneyCell(value?: number | null, bold = false, fillColor?: string) {
    if (value == null || value === 0) return { text: '', fontSize: 8 };

    return {
      columns: [
        {
          text: '$',
          width: 7,
          fontSize: 8,
          bold,
          fillColor: fillColor,
          margin: [0, 2]
        },
        {
          text: this.money(value),
          width: '*',
          alignment: 'right',
          fontSize: 8,
          bold,
          fillColor: fillColor,
          margin: [0, 2]
        }
      ],
      columnGap: 0
    };
  }

  private money(value?: number | null): string {
    if (value == null || value === 0) return '';
    return this.decimalPipe.transform(value, '1.2-2') ?? '';
  }

}
