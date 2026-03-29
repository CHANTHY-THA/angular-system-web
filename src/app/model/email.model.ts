export class EmailModel{
    cc:string[]
    from:string
    to:string[]
    attachFile:string[]
    subject:string
    text:string[] // multiple Line
    reference:any
    byUser:number
    message: string
    url: string
    invoiceNumber: string
    htmlTemplate: string
    billingID: number
}