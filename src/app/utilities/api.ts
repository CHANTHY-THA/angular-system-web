import { environment } from "src/environments/environment"

export class Api {
  //static  Login = Api.url+"/oauth/token"/
  // static readonly url = "http://localhost:8081";

  // uat
  // static readonly url = "http://uatbooking.cksntransport.com:8081"

  // prod
  // static readonly url = "https://booking.cksntransport.com:8081"

  // environment api
  static readonly url = environment.api_base_url;

  // costServiceItem
  static readonly createdCostServiceItem = Api.url + "/CostServiceItem/createdCostServiceItem"
  static readonly getListOfCostServiceItem = Api.url + "/CostServiceItem/getListOfCostServiceItem"
  static readonly deleteCostServiceItemByID = Api.url + "/CostServiceItem/deleteCostServiceItemByID"
  static readonly getCostServiceItemByID = Api.url + "/CostServiceItem/getCostServiceItemByID"
  static readonly filterCostServiceItemByDate = Api.url + "/CostServiceItem/filterCostServiceItemByDate"

  // upload image api
  static readonly saveFilesUpload = Api.url + "/UploadFiles/saveFilesUpload"
  static readonly getFilesByServiceID = Api.url + '/UploadFiles/getFilesByServiceID';
  static readonly removeFilesByID = Api.url + '/UploadFiles/removeFilesByID';
  static readonly getFilesUploadByName = Api.url + '/UploadFiles/getFilesUploadByName';

  // diesel location
  static readonly saveDieselLocation = Api.url + "/dieselLocation/saveDieselLocation"
  static readonly getDieselLocationByID = Api.url + "/dieselLocation/getDieselLocationByID"
  static readonly getDieselLocationByFilter = Api.url + "/dieselLocation/getDieselLocationByFilter"
  static readonly getAllDieselLocationList = Api.url + "/dieselLocation/getAllDieselLocationList"
  static readonly getDieselLocationList = Api.url + "/dieselLocation/getDieselLocationList"
  static readonly getCountDieselLocation = Api.url + "/dieselLocation/getCountDieselLocation"
  static readonly deleteDieselLocationByID = Api.url + "/dieselLocation/deleteDieselLocationByID"

  // fleet management cost
  static readonly saveContainerCost = Api.url + "/ContainerCost/saveContainerCost"
  static readonly saveContainerCostMultiple = Api.url + "/ContainerCost/saveContainerCostMultiple"
  static readonly getContainerCostByID = Api.url + "/ContainerCost/getContainerCostByID"
  static readonly getCostByContainerID = Api.url + "/ContainerCost/getCostByContainerID"
  static readonly getListContainerCost = Api.url + "/ContainerCost/getListContainerCost"
  static readonly getCountContainerCost = Api.url + "/ContainerCost/getCountContainerCost"
  static readonly getCountContainerCostFilter = Api.url + "/ContainerCost/getCountContainerCostFilter"
  static readonly getContainerCostBySearch = Api.url + "/ContainerCost/getContainerCostBySearch"
  static readonly onUpdateContainerCostStatus = Api.url + "/ContainerCost/onUpdateContainerCostStatus"
  static readonly removeContainerCostByID = Api.url + "/ContainerCost/removeContainerCostByID"
  static readonly getContainerCostByFilter = Api.url + "/ContainerCost/getContainerCostByFilter"

  // fleet management diesel
  static readonly saveContainerDiesel = Api.url + "/containerDiesel/saveContainerDiesel"
  static readonly getDieselByContainerID = Api.url + "/containerDiesel/getDieselByContainerID"
  static readonly deleteDieselByID = Api.url + "/containerDiesel/deleteDieselByID"


  // telegram
  static readonly sendFleetOrder = Api.url + "/api/telegram/sendFleetOrder"
  static readonly onSaveFleetOrder = Api.url + "/api/telegram/onSaveFleetOrder"
  static readonly deleteTelegramMessage = Api.url + "/api/telegram/deleteTelegramMessage"

  // THC sale service
  static readonly saveThcService = Api.url + "/thcService/saveThcService"
  static readonly getThcServiceList = Api.url + "/thcService/getThcServiceList"
  static readonly getAllThcServiceList = Api.url + "/thcService/getAllThcServiceList"
  static readonly getCountThcService = Api.url + "/thcService/getCountThcService"
  static readonly getThcServiceByID = Api.url + "/thcService/getThcServiceByID"
  static readonly removeThcServiceByID = Api.url + "/thcService/removeThcServiceByID"
  static readonly getThcServiceByFilter = Api.url + "/thcService/getThcServiceByFilter"

  // fleet biz partner
  static readonly onSaveFleetBizPartner = Api.url + "/fleetBizPartner/onSaveFleetBizPartner"
  static readonly onUpdateFleetBizPartner = Api.url + "/fleetBizPartner/onUpdateFleetBizPartner"
  static readonly removeFleetBizPartnerByID = Api.url + "/fleetBizPartner/removeFleetBizPartnerByID"
  static readonly getFleetBizPartnerList = Api.url + "/fleetBizPartner/getFleetBizPartnerList"
  static readonly getFleetBizPartnerByID = Api.url + "/fleetBizPartner/getFleetBizPartnerByID"
  static readonly getFleetBizPartnerBySearch = Api.url + "/fleetBizPartner/getFleetBizPartnerBySearch"
  static readonly getFleetBizPartnerByFilter = Api.url + "/fleetBizPartner/getFleetBizPartnerByFilter"
  static readonly checkDataExist = Api.url + "/fleetBizPartner/checkDataExist"
  // static readonly fleetorder = Api.biz_partner_url + "/webhook/fleetorder"

  // notification
  static readonly getNotifications = Api.url + "/notification/getNotifications"
  static readonly updateNotification = Api.url + "/notification/updateNotification"
  static readonly deleteNotification = Api.url + "/notification/deleteNotification"

  // fleet view template
  static readonly addFleetView = Api.url + "/fleetView/addFleetView"
  static readonly getFleetViewByID = Api.url + "/fleetView/getFleetViewByID"

  // user
  // get access token
  static readonly getAccessToken = Api.url + "/oauth/token"
  static readonly Login = Api.url + "/user/login"
  static readonly addUser = Api.url + "/user/addUser"
  static readonly updateUser = Api.url + "/user/updateUser"
  static readonly findUserByID = Api.url + "/user/findUserByID"
  static readonly getListUsers = Api.url + "/user/getListUsers"
  static readonly getCountUsers = Api.url + "/user/getCountUsers"
  static readonly getUserByGroups = Api.url + "/user/getUserByGroups"
  static readonly removeUserByID = Api.url + "/user/removeUserByID"
  // static readonly getListUserByPosition = Api.url + "/user/getListUserByPosition"
  static readonly getListUserOperation = Api.url + "/user/getListUserOperation"
  static readonly getAllListUser = Api.url + "/user/getAllListUser"
  static readonly getUserByName = Api.url + "/user/getUserByName"
  static readonly getListOperationBooking = Api.url + "/user/getListOperationBooking"
  static readonly getListOperationExpense = Api.url + "/user/getListOperationExpense"
  static readonly getListOperationThcRequest = Api.url + "/user/getListOperationThcRequest"
  static readonly getListOperationBilling = Api.url + "/user/getListOperationBilling"
  static readonly getListUserDutyTax = Api.url + "/user/getListUserDutyTax"
  static readonly getListUserPaymentVoucher = Api.url + "/user/getListUserPaymentVoucher"
  static readonly getListUserContainerCost = Api.url + "/user/getListUserContainerCost"
  static readonly updatePassword = Api.url + "/user/updatePassword"
  static readonly resetPassword = Api.url + "/user/resetPassword"
  static readonly changePassword = Api.url + "/user/changePassword"
  static readonly getApproveByID = Api.url + "/User/findUserByID";
  static readonly getUserImage = Api.url + "/User/getUserImage";

  // truck
  static readonly getListTruckByDriver = Api.url + "/truck/getListTruckByDriver"
  static readonly getAllTruck = Api.url + "/truck/getAllTruck";
  static readonly getTruckList = Api.url + "/truck/getTruckList";
  static readonly getCountTrucks = Api.url + "/truck/getCountTrucks";
  static readonly saveTruck = Api.url + "/truck/saveTruck";
  static readonly removeTruck = Api.url + "/truck/removeTruck";
  static readonly getTruckByPlateNo = Api.url + "/truck/getTruckByPlateNo";
  static readonly getTruckByID = Api.url + "/truck/getTruckByID";

  // group
  static readonly getGroupByDepartmentID = Api.url + "/group/getGroupByDepartmentID"
  static readonly getPermissionByGroupID = Api.url + "/group/getPermissionByGroupID"
  static readonly getListGroups = Api.url + "/group/getListGroups"
  static readonly getCountGroups = Api.url + "/group/getCountGroups"
  static readonly addGroup = Api.url + "/group/addGroup"
  static readonly getGroupByName = Api.url + "/group/getGroupByName"
  static readonly deleteGroup = Api.url + "/group/deleteGroup"

  // group border
  static readonly addGroupBorder = Api.url + "/groupBorder/addGroupBorder"
  static readonly getGroupBorderList = Api.url + "/groupBorder/getGroupBorderList"
  static readonly getCountGroupBorder = Api.url + "/groupBorder/getCountGroupBorder"
  static readonly getListGroupBorder = Api.url + "/groupBorder/getListGroupBorder"
  static readonly getGroupBorderByName = Api.url + "/groupBorder/getGroupBorderByName"
  static readonly deleteGroupBorderByID = Api.url + "/groupBorder/deleteGroupBorderByID"

  // department
  static readonly getAllListDepartments = Api.url + "/department/getAllListDepartments"
  static readonly getListDepartment = Api.url + "/department/getListDepartment"
  static readonly getCountDepartment = Api.url + "/department/getCountDepartment"
  static readonly addDepartment = Api.url + "/department/addDepartment"
  static readonly deleteDepartmentByID = Api.url + "/department/deleteDepartmentByID"
  static readonly getDepartmentByName = Api.url + "/department/getDepartmentByName"

  // predata
  static readonly getListCriterial = Api.url + "/predata/getListCriterial"
  static readonly getListPredatas = Api.url + "/predata/getListPredatas"
  static readonly getPredataByCriterial = Api.url + "/predata/getPredataByCriterial"
  static readonly addPreData = Api.url + "/predata/addPreData"
  static readonly getCountPredatas = Api.url + "/predata/getCountPredatas"
  static readonly getPreDefinedsCarrierByCriterial = Api.url + "/predata/getPreDefinedsCarrierByCriterial"


  // customer 
  static readonly addCustomers = Api.url + "/Customer/addCustomers"
  static readonly getCountCustomers = Api.url + "/Customer/getCountCustomers"
  static readonly getListCustomers = Api.url + "/Customer/getListCustomers"
  static readonly getCustomerByType = Api.url + "/Customer/getCustomerByType"
  static readonly findCustomerByID = Api.url + "/Customer/findCustomerByID"
  static readonly removeCustomer = Api.url + "/Customer/removeCustomer"
  static readonly getCustomerByName = Api.url + "/Customer/getCustomerByName"
  static readonly getListCustomerExport = Api.url + "/Customer/getListCustomerExport"
  static readonly getAllConsignee = Api.url + "/Customer/getAllConsignee"

  // business
  static readonly getAllBusinessPartners = Api.url + "/business/getAllBusinessPartners"
  static readonly getCountBusinessPartner = Api.url + "/business/getCountBusinessPartner"
  static readonly getListBusinessPartner = Api.url + "/business/getListBusinessPartner"
  static readonly getBusinessPartnerByID = Api.url + "/business/getBusinessPartnerByID"
  static readonly saveBusinessPartner = Api.url + "/business/saveBusinessPartner"
  static readonly removeBusinessPartnerByID = Api.url + "/business/removeBusinessPartnerByID"
  static readonly getBizPartnerByName = Api.url + "/business/getBizPartnerByName"

  // carrier
  static readonly getAllCarriers = Api.url + "/carrier/getAllCarriers"
  static readonly getListCarriers = Api.url + "/carrier/getListCarriers"
  static readonly getCarriersByID = Api.url + "/carrier/getCarriersByID"
  static readonly addCarrier = Api.url + "/carrier/addCarrier"
  static readonly removeCarrier = Api.url + "/carrier/removeCarrier"
  static readonly getCarrierByName = Api.url + "/carrier/getCarrierByName"
  static readonly importCarrier = Api.url + "/carrier/importCarrier"

  //  booking 
  static readonly saveBooking = Api.url + "/booking/saveBooking"
  static readonly getCountBookings = Api.url + "/booking/getCountBookings"
  static readonly getListBookings = Api.url + "/booking/getListBookings"
  static readonly getBookingByID = Api.url + "/booking/getBookingByID"
  static readonly getBookingContainerByID = Api.url + "/booking/getBookingContainerByID"
  static readonly removeBooking = Api.url + "/booking/removeBooking"
  static readonly updateBookingStatus = Api.url + "/booking/updateBookingStatus"
  static readonly getBookingsReport = Api.url + "/booking/getBookingsReport"
  static readonly getBookingByCKSNNo = Api.url + "/booking/getBookingByCKSNNo"
  static readonly getBookingByCKSNNoExpense = Api.url + "/booking/getBookingByCKSNNoExpense"
  static readonly getBookingCKSNNo = Api.url + "/booking/getBookingCKSNNo"
  static readonly getBookingExpenseCKSNNo = Api.url + "/booking/getBookingExpenseCKSNNo"
  static readonly getBookingUserByID = Api.url + "/booking/getBookingUserByID"
  static readonly updateBookingOperation = Api.url + "/booking/updateBookingOperation"
  static readonly getBookingStatusFilter = Api.url + "/booking/getBookingStatusFilter"
  static readonly getNewbookingReport = Api.url + "/booking/getNewbookingReport"
  static readonly getNewBooking = Api.url + "/booking/getNewBooking"
  static readonly getCountBookingDetail = Api.url + "/booking/getCountBookingDetail"
  static readonly getCountNotBillingDetail = Api.url + "/booking/getCountNotBillingDetail"
  static readonly getBookingListDetail = Api.url + "/booking/getBookingListDetail"
  static readonly getNotBillingListDetail = Api.url + "/booking/getNotBillingListDetail"
  static readonly getBookingsDetailReport = Api.url + "/booking/getBookingsDetailReport"
  static readonly getNotBillingReport = Api.url + "/booking/getNotBillingReport"
  static readonly getBookingByFileBilling = Api.url + "/booking/getBookingByFileBilling"
  static readonly getBookingByFileDutyTax = Api.url + "/booking/getBookingByFileDutyTax"
  static readonly getBookingByFileVoucher = Api.url + "/booking/getBookingByFileVoucher"

  // partner call api
  static readonly getBookingPartnerByID = Api.url + "/booking/api/getBookingPartnerByID"
  // static readonly getGenerateCKSNCode =  Api.url+"/booking/getGenerateCKSNCode"
  // static readonly getBookingListAPI = Api.url + "/booking/getBookingListAPI"

  // Pre service operation
  static readonly saveServiceOperation = Api.url + "/serviceoperation/saveServiceOperation"
  static readonly getListserviceOperations = Api.url + "/serviceoperation/getListserviceOperations"
  static readonly getAllListserviceOperations = Api.url + "/serviceoperation/getAllListserviceOperations"
  static readonly getServiceOperationByID = Api.url + "/serviceoperation/getServiceOperationByID"
  static readonly getServiceOperationByName = Api.url + "/serviceoperation/getServiceOperationByName"
  static readonly getCountServiceOperations = Api.url + "/serviceoperation/getCountServiceOperations"
  static readonly removeServiceOperation = Api.url + "/serviceoperation/removeServiceOperation"

  // Chart of account
  static readonly saveCoa = Api.url + "/coa/saveCoa"
  static readonly getAllCoas = Api.url + "/coa/getAllCoas"
  static readonly getCoaList = Api.url + "/coa/getCoaList"
  static readonly getCountCoa = Api.url + "/coa/getCountCoa"
  static readonly getCoaByID = Api.url + "/coa/getCoaByID"
  static readonly getCoaByFilter = Api.url + "/coa/getCoaByFilter"
  static readonly getCoaByAccountCode = Api.url + "/coa/getCoaByAccountCode"
  static readonly removeCoaByID = Api.url + "/coa/removeCoaByID"
  static readonly importCoa = Api.url + "/coa/importCoa"

  // Office
  static readonly getAllOffices = Api.url + "/offices/getAllOffices"

  // Expense Customer 
  static readonly saveCustomerExpense = Api.url + "/customerExpense/saveCustomerExpense"
  static readonly getAllExpenseCustomers = Api.url + "/customerExpense/getAllExpenseCustomers"
  static readonly getCustomerExpenseList = Api.url + "/customerExpense/getCustomerExpenseList"
  static readonly getCountCustomerExpense = Api.url + "/customerExpense/getCountCustomerExpense"
  static readonly getCustomerExpenseByID = Api.url + "/customerExpense/getCustomerExpenseByID"
  static readonly removeCustomerExpenseByID = Api.url + "/customerExpense/removeCustomerExpenseByID"
  static readonly getCustomerExpenseByName = Api.url + "/customerExpense/getCustomerExpenseByName"

  // expense service operation 
  static readonly saveExpense = Api.url + "/expense/saveExpense"
  static readonly removeExpenseServiceoperation = Api.url + "/expense/removeExpenseServiceoperation"

  // expense operation request
  static readonly saveExpenseOperation = Api.url + "/expenseoperation/saveExpenseOperation"
  static readonly getListExpenseOperations = Api.url + "/expenseoperation/getListExpenseOperations"
  static readonly getExistingExpenseBycksnfile = Api.url + "/expenseoperation/getExistingExpenseBycksnfile"
  static readonly getExpenseByID = Api.url + "/expenseoperation/getExpenseByID"
  static readonly getExpenseRequestByCKSNNo = Api.url + "/expenseoperation/getExpenseRequestByCKSNNo"
  static readonly removeExpense = Api.url + "/expenseoperation/removeExpense"
  static readonly getEnterBatchReport = Api.url + "/expenseoperation/getEnterBatchReport"
  static readonly getListExpenseByFilter = Api.url + "/expenseoperation/getListExpenseByFilter"
  static readonly updateckoperationByID = Api.url + "/expenseoperation/updateckoperationByID"
  static readonly updateExpenseStatus = Api.url + "/expenseoperation/updateExpenseStatus"
  static readonly getExpenseSummaryReport = Api.url + "/expenseoperation/getExpenseSummaryReport"
  static readonly updateNumOfexist = Api.url + "/expenseoperation/updateNumOfexist"
  static readonly getExpenseReport = Api.url + "/expenseoperation/getExpenseReport"
  static readonly getExpenseNotification = Api.url + "/expenseoperation/getExpenseNotification"
  static readonly getCustomerJobReport = Api.url + "/expenseoperation/getCustomerJobReport"
  static readonly approveExpense = Api.url + "/expenseoperation/approveExpense"
  static readonly saveDataImportExpense = Api.url + "/expenseoperation/saveDataImportExpense"
  static readonly getBillingExpenseRequestByCKSNFile = Api.url + "/expenseoperation/getBillingExpenseRequestByCKSNFile"

  // Thc Request Expense
  static readonly saveThcRequestExpense = Api.url + "/thcrequestexpense/saveThcRequestExpense"
  static readonly getThcRequestExpenseList = Api.url + "/thcrequestexpense/getThcRequestExpenseList"
  static readonly getThcRequestExpenseByID = Api.url + "/thcrequestexpense/getThcRequestExpenseByID"
  static readonly removeThceRequest = Api.url + "/thcrequestexpense/removeThceRequest"
  static readonly getCountThcRequest = Api.url + "/thcrequestexpense/getCountThcRequest"
  static readonly getThcRequestByCKSNFile = Api.url + "/thcrequestexpense/getThcRequestByCKSNFile"
  static readonly getThcRequestByFilter = Api.url + "/thcrequestexpense/getThcRequestByFilter"
  static readonly getThcRequestByBookingID = Api.url + "/thcrequestexpense/getThcRequestByBookingID"
  static readonly getthcEnterBatchReport = Api.url + "/thcrequestexpense/getthcEnterBatchReport"
  static readonly getthcExpenseSummaryReport = Api.url + "/thcrequestexpense/getthcExpenseSummaryReport"
  static readonly getthcDepositContainerReport = Api.url + "/thcrequestexpense/getthcDepositContainerReport"
  static readonly getThcRequestNotification = Api.url + "/thcrequestexpense/getThcRequestNotification"
  static readonly updateNumOfexistThc = Api.url + "/thcrequestexpense/updateNumOfexistThc"
  static readonly updateThcRequestStatus = Api.url + "/thcrequestexpense/updateThcRequestStatus"

  // Thc Pre Data Carrier
  static readonly saveThcPredata = Api.url + "/thcpredatacarrier/saveThcPredata"
  static readonly getThcPredataList = Api.url + "/thcpredatacarrier/getThcPredataList"
  static readonly getCountThcPredata = Api.url + "/thcpredatacarrier/getCountThcPredata"
  static readonly getThcPredataByID = Api.url + "/thcpredatacarrier/getThcPredataByID"
  static readonly removeThcePredata = Api.url + "/thcpredatacarrier/removeThcePredata"
  static readonly getThcPredataByName = Api.url + "/thcpredatacarrier/getThcPredataByName"
  static readonly getAllThcPredataList = Api.url + "/thcpredatacarrier/getAllThcPredataList"

  // expense template
  static readonly saveExpenseTemplate = Api.url + "/expensetemplate/saveExpenseTemplate"
  static readonly saveTemplate = Api.url + "/expensetemplate/saveTemplate"
  static readonly getExpTemList = Api.url + "/expensetemplate/getExpTemList"
  static readonly getShareExpenseTemplate = Api.url + "/expensetemplate/getShareExpenseTemplate"
  static readonly removeExpenseTemplate = Api.url + "/expensetemplate/removeExpenseTemplate"
  static readonly getExpenseTemplateByID = Api.url + "/expensetemplate/getExpenseTemplateByID"
  static readonly getListExpenseTemplate = Api.url + "/expensetemplate/getListExpenseTemplate"
  static readonly getTemplateByID = Api.url + "/expensetemplate/getTemplateByID"
  static readonly removeTemplate = Api.url + "/expensetemplate/removeTemplate"
  static readonly getCountExpenseTemplate = Api.url + "/expensetemplate/getCountExpenseTemplate"
  static readonly onSearchTemplateByName = Api.url + "/expensetemplate/onSearchTemplateByName"
  static readonly getExportExpenseTemplate = Api.url + "/expensetemplate/getExportExpenseTemplate"

  // duty tax request
  static readonly saveDutyTaxRequest = Api.url + "/dutyTax/saveDutyTaxRequest"
  static readonly getDutyTaxRequestList = Api.url + "/dutyTax/getDutyTaxRequestList"
  static readonly getCountDutyTaxRequest = Api.url + "/dutyTax/getCountDutyTaxRequest"
  static readonly getDutyTaxByID = Api.url + "/dutyTax/getDutyTaxByID"
  static readonly removeDutyTaxByID = Api.url + "/dutyTax/removeDutyTaxByID"
  static readonly getDutyTaxRequestByFile = Api.url + "/dutyTax/getDutyTaxRequestByFile"
  static readonly getCountDutyTaxRequestByFilter = Api.url + "/dutyTax/getCountDutyTaxRequestByFilter"
  static readonly getDutyTaxRequestByFilter = Api.url + "/dutyTax/getDutyTaxRequestByFilter"
  static readonly updateDutyTaxRequest = Api.url + "/dutyTax/updateDutyTaxRequest"
  static readonly getSummaryDutyTaxReport = Api.url + "/dutyTax/getSummaryDutyTaxReport"
  static readonly getDutyTaxReport = Api.url + "/dutyTax/getDutyTaxReport"
  static readonly getDutyTaxByBookingID = Api.url + "/dutyTax/getDutyTaxByBookingID"

  // duty tax service
  static readonly saveDutyTaxService = Api.url + "/dutyTax/saveDutyTaxService"
  static readonly getListDutyTaxItem = Api.url + "/dutyTax/getListDutyTaxItem"
  static readonly getCountDutyTaxService = Api.url + "/dutyTax/getCountDutyTaxService"
  static readonly getAllDutyTaxItem = Api.url + "/dutyTax/getAllDutyTaxItem"
  static readonly getDutyTaxServiceByID = Api.url + "/dutyTax/getDutyTaxServiceByID"
  static readonly getDutyTaxServiceByName = Api.url + "/dutyTax/getDutyTaxServiceByName"
  static readonly removeDutyTaxServiceByID = Api.url + "/dutyTax/removeDutyTaxServiceByID"

  // duty tax rate
  static readonly saveDutyTaxRate = Api.url + "/dutyTax/saveDutyTaxRate"
  static readonly getDutyTaxRateList = Api.url + "/dutyTax/getDutyTaxRateList"
  static readonly getDutyTaxRateByID = Api.url + "/dutyTax/getDutyTaxRateByID"
  static readonly getDutyTaxRateByDate = Api.url + "/dutyTax/getDutyTaxRateByDate"
  static readonly getDutyTaxRateByFilter = Api.url + "/dutyTax/getDutyTaxRateByFilter"
  static readonly getCountDutyTaxRate = Api.url + "/dutyTax/getCountDutyTaxRate"
  static readonly deleteDutyTaxByID = Api.url + "/dutyTax/deleteDutyTaxByID"
  static readonly getLatestDutyTaxRate = Api.url + "/dutyTax/getLatestDutyTaxRate"

  //port
  static readonly getPortList = Api.url + "/port/getPortList"
  static readonly getPortByCountryList = Api.url + "/port/getPortByCountryList"
  static readonly getPortListWithSize = Api.url + "/port/getPortListWithSize"
  static readonly getPortByID = Api.url + "/port/getPortByID"
  static readonly addPort = Api.url + "/port/addPort"
  static readonly getCountPorts = Api.url + "/port/getCountPorts"
  static readonly getPortByName = Api.url + "/port/getPortByName"

  static readonly addDocuments = Api.url + "/document/addDocuments"
  static readonly getListDocuments = Api.url + "/document/getListDocuments"
  static readonly deleteDocument = Api.url + "/document/deleteDocument"

  // container
  static readonly getListContainers = Api.url + "/container/getListContainers"
  static readonly saveContainer = Api.url + "/container/saveContainer"
  static readonly getContainerByID = Api.url + "/container/getContainerByID"
  static readonly removeContainerByID = Api.url + "/container/removeContainerByID"
  static readonly getMultiDropByContainers = Api.url + "/container/getMultiDropByContainers"
  static readonly saveMultiDelivery = Api.url + "/container/saveMultiDelivery"
  static readonly saveTheContainer = Api.url + "/container/saveTheContainer"
  static readonly saveDataImport = Api.url + "/container/saveDataImport"
  static readonly getContainerByName = Api.url + "/container/getContainerByName"
  static readonly getContainerFiler = Api.url + "/container/getContainerFiler"
  static readonly removeContainer = Api.url + "/container/removeContainer"
  static readonly getExportContainer = Api.url + "/container/getExportContainer"
  static readonly onUpdateStatusContainer = Api.url + "/container/onUpdateStatusContainer"
  static readonly getBookingNotification = Api.url + "/container/getBookingNotification"
  static readonly getContainerByStatusFilter = Api.url + "/container/getContainerByStatusFilter"
  static readonly onAssignBizPartner = Api.url + "/container/onAssignBizPartner"
  static readonly onUpdateContainerBizPartner = Api.url + "/container/onUpdateContainerBizPartner"

  // broker
  static readonly getAllBrokers = Api.url + "/broker/getAllBrokers";

  // page 
  static readonly getAllPages = Api.url + "/page/getAllPages"
  static readonly savePage = Api.url + "/page/savePage"

  // send mail 
  static readonly sendMail = Api.url + "/mail/sendMail"

  // country 
  static readonly getListCountrys = Api.url + "/Country/getListCountrys"

  // dashboard 
  static readonly getCountBookingStatusInMonth = Api.url + "/dashboard/getCountBookingStatusInMonth"
  static readonly getCountDataInMonth = Api.url + "/dashboard/getCountDataInMonth"
  static readonly getCountMonthlyBooking = Api.url + "/dashboard/getCountMonthlyBooking"
  static readonly getCountBillingStatusInMonth = Api.url + "/dashboard/getCountBillingStatusInMonth"

  // booking report
  static readonly getEmptyReport = Api.url + "/report/getEmptyReport"
  static readonly getEIRReport = Api.url + "/report/getEIRReport"
  static readonly getConsoleReport = Api.url + "/report/getConsoleReport"
  static readonly getExportConsoleReport = Api.url + "/report/getExportConsoleReport"
  static readonly getExportLadenDailyReport = Api.url + "/report/getExportLadenDailyReport"

  // dry port trucking
  static readonly saveDryPort = Api.url + "/dryport/saveDryPort"
  static readonly getAllDryPortList = Api.url + "/dryport/getAllDryPortList"
  static readonly getDryPortList = Api.url + "/dryport/getDryPortList"
  static readonly getCountDryPort = Api.url + "/dryport/getCountDryPort"
  static readonly getDryPortByID = Api.url + "/dryport/getDryPortByID"
  static readonly getDryPortByName = Api.url + "/dryport/getDryPortByName"
  static readonly removeDryPortByID = Api.url + "/dryport/removeDryPortByID"

  // billing
  static readonly saveBillingRequest = Api.url + "/billing/saveBillingRequest"
  static readonly getBillingRequestList = Api.url + "/billing/getBillingRequestList"
  static readonly getBillingRequestByID = Api.url + "/billing/getBillingRequestByID"
  static readonly getBillingRequestByIDs = Api.url + "/billing/getBillingRequestByIDs"
  static readonly getBillingRequestByBookingID = Api.url + "/billing/getBillingRequestByBookingID"
  static readonly getBillingRequestByFilter = Api.url + "/billing/getBillingRequestByFilter"
  static readonly getBillingRequestByFile = Api.url + "/billing/getBillingRequestByFile"
  static readonly getBillingInvoice = Api.url + "/billing/getBillingInvoice"
  static readonly removeBilling = Api.url + "/billing/removeBilling"
  static readonly transferInvoiceNo = Api.url + "/billing/transferInvoiceNo"
  static readonly getBillingARControlReport = Api.url + "/billing/getBillingARControlReport"
  static readonly getBillingInvoicePostingReport = Api.url + "/billing/getBillingInvoicePostingReport"
  static readonly getBillingInvoiceStatusReport = Api.url + "/billing/getBillingInvoiceStatusReport"
  static readonly onUpdateJobNumber = Api.url + "/billing/onUpdateJobNumber"
  static readonly getBillingReport = Api.url + "/billing/getBillingReport"
  static readonly getBillingDetailReport = Api.url + "/billing/getBillingDetailReport"
  static readonly getBillingSOAReport = Api.url + "/billing/getBillingSOAReport"
  static readonly updateBillingStatusByID = Api.url + "/billing/updateBillingStatusByID"
  static readonly updateBillingStatus = Api.url + "/billing/updateBillingStatus"
  static readonly getBillingPreviousMonthInvoice = Api.url + "/billing/getBillingPreviousMonthInvoice"
  static readonly saveDataImportBillingRequest = Api.url + "/billing/saveDataImportBillingRequest"
  static readonly onUpdateRejectBilling = Api.url + "/billing/onUpdateRejectBilling"
  static readonly getRequestRejectBillingList = Api.url + "/billing/getRequestRejectBillingList"
  static readonly getCountRequestRejectBilling = Api.url + "/billing/getCountRequestRejectBilling"

  // billing customer deposit
  static readonly saveBillingDeposit = Api.url + "/billing-deposit/saveBillingDeposit"
  static readonly getBillingDepositList = Api.url + "/billing-deposit/getBillingDepositList"
  static readonly getCountBillingDeposit = Api.url + "/billing-deposit/getCountBillingDeposit"
  static readonly getBillingDepositByID = Api.url + "/billing-deposit/getBillingDepositByID"
  static readonly getBillingDepositByCKSNFile = Api.url + "/billing-deposit/getBillingDepositByCKSNFile"
  static readonly removeBillingDeposit = Api.url + "/billing-deposit/removeBillingDeposit"
  static readonly saveDataCustomerDepositImport = Api.url + "/billing-deposit/saveDataCustomerDepositImport"
  static readonly getBillingDepositReport = Api.url + "/billing-deposit/getBillingDepositReport"

  // billing service
  static readonly saveBillingRate = Api.url + "/billing-rate/saveBillingRate"
  static readonly getListBillingRate = Api.url + "/billing-rate/getListBillingRate"
  static readonly getCountRateService = Api.url + "/billing-rate/getCountRateService"
  static readonly getRateByID = Api.url + "/billing-rate/getRateByID"
  static readonly getAllListRateservice = Api.url + "/billing-rate/getAllListRateservice"
  static readonly getBillingServiceByName = Api.url + "/billing-rate/getBillingServiceByName"
  static readonly removeBillingServiceByID = Api.url + "/billing-rate/removeBillingServiceByID"
  static readonly saveDataImportBilling = Api.url + "/billing-rate/saveDataImportBilling"

  // exchange rate
  static readonly saveExchangeRate = Api.url + "/exchange-rate/saveExchangeRate"
  static readonly getExchangeRateList = Api.url + "/exchange-rate/getExchangeRateList"
  static readonly getExchangeRateByID = Api.url + "/exchange-rate/getExchangeRateByID"
  static readonly removeExchangeRate = Api.url + "/exchange-rate/removeExchangeRate"

  // exchange rate history
  static readonly saveExchangeHistory = Api.url + "/exchange-rate-history/saveExchangeHistory"
  static readonly getExchangeHistoryList = Api.url + "/exchange-rate-history/getExchangeHistoryList"
  static readonly getCountExchangeRateHistory = Api.url + "/exchange-rate-history/getCountExchangeRateHistory"
  static readonly getExchangeRateByDate = Api.url + "/exchange-rate-history/getExchangeRateByDate"
  static readonly removeExchangeRateHistoryByID = Api.url + "/exchange-rate-history/removeExchangeRateHistoryByID"

  // bank account information
  static readonly getBankAccountList = Api.url + "/bank-account/getBankAccountList"

  // setting 
  static readonly saveSetting = Api.url + "/setting/saveSetting"
  static readonly getSettingByPage = Api.url + "/setting/getSettingByPage"
  static readonly getSettingByUser = Api.url + "/setting/getSettingByUser"

  // partner portal request
  static readonly loginPortal = Api.url + "/user/loginPortal"
  static readonly getPartnerPortalListInBooking = Api.url + "/partnerPortal/getPartnerPortalListInBooking"
  static readonly getPartnerPortalByID = Api.url + "/partnerPortal/getPartnerPortalByID"
  static readonly getPortalRequestByFile = Api.url + "/partnerPortal/getPortalRequestByFile"
  static readonly getPartnerPortalByFilter = Api.url + "/partnerPortal/getPartnerPortalByFilter"
  static readonly getCountPartnerPortalByFilter = Api.url + "/partnerPortal/getCountPartnerPortalByFilter"
  static readonly updatePartnerPortalStatus = Api.url + "/partnerPortal/updatePartnerPortalStatus"
  static readonly getPartnerPortalStatus = Api.url + "/partnerPortal/getPartnerPortalStatus"
  static readonly getPartnerUserList = Api.url + "/partnerPortal/getPartnerUserList"
  static readonly getEnterBatchPartnerReport = Api.url + "/partnerPortal/getEnterBatchPartnerReport"
  static readonly getPartnerPortalOffice = Api.url + "/partnerPortal/getPartnerPortalOffice"
  static readonly getExpensePartnerReport = Api.url + "/partnerPortal/getExpensePartnerReport"
  static readonly saveDataImportPartnerRequest = Api.url + "/partnerPortal/saveDataImportPartnerRequest"

  // payment voucher
  static readonly saveVoucherRequest = Api.url + "/voucher/saveVoucherRequest"
  static readonly getPaymentVoucherByID = Api.url + "/voucher/getPaymentVoucherByID"
  static readonly getPaymentVoucherList = Api.url + "/voucher/getPaymentVoucherList"
  static readonly getPaymentVoucherListByFilter = Api.url + "/voucher/getPaymentVoucherListByFilter"
  static readonly deleteVoucherByID = Api.url + "/voucher/deleteVoucherByID"
  static readonly getPaymentVoucherBySearch = Api.url + "/voucher/getPaymentVoucherBySearch"
  static readonly getVoucherEnterBatchReport = Api.url + "/voucher/getVoucherEnterBatchReport"
  static readonly getVoucherExpenseBatchReport = Api.url + "/voucher/getVoucherExpenseBatchReport"
  static readonly getVoucherSummaryReport = Api.url + "/voucher/getVoucherSummaryReport"
  static readonly updateVoucherStatus = Api.url + "/voucher/updateVoucherStatus"
  static readonly updateVoucherServiceOrder = Api.url + "/voucher/updateVoucherServiceOrder"


  // voucher item
  static readonly getServiceItemList = Api.url + "/voucherItem/getServiceItemList"
  static readonly getServiceItemByID = Api.url + "/voucherItem/getServiceItemByID"
  static readonly createServiceItem = Api.url + "/voucherItem/createServiceItem"
  static readonly deleteServiceItemByID = Api.url + "/voucherItem/deleteServiceItemByID"
  static readonly searchServiceItemByName = Api.url + "/voucherItem/searchServiceItemByName"
  static readonly updateServiceItem = Api.url + "/voucherItem/updateServiceItem"


}
