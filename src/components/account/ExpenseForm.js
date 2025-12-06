import React, { useState, useEffect } from "react";
import {
  Plus,
  FileText,
  XCircle,
  Landmark,
  Calendar,
  DollarSign,
  Receipt,
  Tag,
} from "lucide-react";
import { Link } from "react-router-dom";
import apiService from "../../services/api.service";
import { jwtDecode } from "jwt-decode";
import Swal from "sweetalert2";
import { BiIdCard } from "react-icons/bi";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../../services/LanguageContext";

const initialFormData = {
  createDate: new Date().toISOString().split("T")[0],
  entryDate: new Date().toISOString().split("T")[0],
  custId: "", // This will be for expense head (P&L subhead)
  tranType: "Expense",
  amount: "",
  narr: "",
  paymentSource: "", // 'bank' or 'cash'
  bankId: "", // Only used if paymentSource is 'bank'
  schoolUdise: "",
  year: "",
  billNo: "",
  headId: "",
  subheadId: "",
  expenseCategory: "", // Additional field for expense categorization
};

const ExpenseForm = ({ isEditMode = false, transactionId = null }) => {
  const [formData, setFormData] = useState(initialFormData);
  const [bankAccounts, setBankAccounts] = useState([]);
  console.log(bankAccounts, " bank accounts");

  const [expenseHeads, setExpenseHeads] = useState([]); // P&L subheads
  const [cashAccount, setCashAccount] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [selectedExpenseHead, setSelectedExpenseHead] = useState(null);
  const [sourceAccountBalance, setSourceAccountBalance] = useState(0);
  const [expensesVoucharData, setExpensesVoucharData] = useState([]);
  const [generalLeadger, setGeneralLeadger] = useState([]);
  const [editMode, setEditMode] = useState(false);
  const [editId, setEditId] = useState(null);
  console.log(generalLeadger);

  const { t } = useLanguage();

  const navigate = useNavigate();

  useEffect(() => {
    fetchInitialData();
    loadexpenseVoucharData();
  }, [isEditMode, transactionId]);
  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const token = sessionStorage.getItem("token");
      if (!token) {
        setError(
          t("expenseForm.tokenNotFound", "Authentication token not found")
        );
        return;
      }

      const decodedToken = jwtDecode(token);
      const udiseNo = decodedToken?.udiseNo;

      if (!udiseNo) {
        setError(
          t("expenseForm.udiseNotFound", "UDISE number not found in token")
        );
        return;
      }

      // प्रारंभिक शाळा UDISE सेट करा
      setFormData((prev) => ({
        ...prev,
        schoolUdise: udiseNo,
      }));

      // बँक खाती, कॅश खाते आणि खर्च मुख्य आणा
      const [banksResponse, partiesResponse] = await Promise.all([
        apiService.getbyid("bank/byudiseno/", udiseNo),
        apiService.getbyid("customermaster/getcustomersbyudise/", udiseNo),
      ]);
      setBankAccounts(banksResponse.data || []);

      // Cash In Hand खाते शोधा
      const cashInHand = (partiesResponse.data || []).find(
        (party) => party.custName === "Cash In Hand"
      );
      setCashAccount(cashInHand);

      // Opening balance तपासा
      let selectedOpn = [];
      try {
        const opnBal = await apiService.getdata(`generalledger/${udiseNo}`);
        setGeneralLeadger(opnBal.data);

        if (opnBal?.data?.length) {
          for (let i = 0; i < opnBal.data.length; i++) {
            const subheadId = opnBal.data[i]?.subhead?.subheadId;
            if (subheadId) {
              selectedOpn.push(subheadId);
            }
          }
        } else {
          Swal.fire({
            icon: "error",
            title: "Oops...",
            text: t(
              "expenseForm.ledgerError",
              "Fill the trial balance entry in General Ledger or ensure Cash In Hand exists in the system!"
            ),
          });
          navigate("/clerk/dashboard");
          return;
        }
      } catch (error) {
        console.error(
          "Error fetching opening balances:",
          error.message || error
        );
      }

      const partyHeads = await apiService.getdata(
        `subheadmaster/getbyudise/${udiseNo}`
      );
      // फक्त Profit & Loss (Expenses) subheads फिल्टर करा
      const expenseSubheads = (partyHeads.data || []).filter(
        (party) =>
          selectedOpn.includes(party.subheadId) &&
          party.headId?.bookSideMaster?.booksideName === "Profit And Loss" // Assuming P&L expenses have this classification
      );
      setExpenseHeads(expenseSubheads || []);

      const calculatefinancialYear = () => {
        const currentDate = new Date();
        const currentYear = currentDate.getFullYear();
        const currentMonth = currentDate.getMonth(); // 0-11 (Jan-Dec)

        // If current month is June (5) or later, academic year is currentYear-nextYear
        if (currentMonth >= 3) {
          return `${currentYear}-${currentYear + 1}`;
        }
        return `${currentYear - 1}-${currentYear}`;
      };

      setFormData((prev) => ({ ...prev, year: calculatefinancialYear() }));

      if (isEditMode && transactionId) {
        // विद्यमान व्यवहार डेटा आणा
        const existingData = await apiService.getbyid(
          "expense/",
          transactionId
        );
        if (existingData.data) {
          setFormData((prev) => ({
            ...prev,
            ...existingData.data,
            entryDate: existingData.data.entryDate || prev.entryDate,
            createDate: existingData.data.createDate || prev.createDate,
          }));
        }
      }
    } catch (err) {
      console.error(
        t("expenseForm.initialLoadFail", "Failed to load initial data:"),
        err
      );
      setError(
        `${t("expenseForm.initialLoadFail", "Failed to load initial data:")} ${
          err.message
        }`
      );
    } finally {
      setLoading(false);
    }
  };

  const loadexpenseVoucharData = async () => {
    try {
      const token = sessionStorage.getItem("token");
      if (!token) {
        setError(
          t("expenseForm.tokenNotFound", "Authentication token not found")
        );
        return;
      }

      const decodedToken = jwtDecode(token);
      const udiseNo = decodedToken?.udiseNo;

      const res = await apiService.getdata(
        `expensesvouchar/getByUdise/${udiseNo}`
      );
      console.log(res.data, "expenses");

      setExpensesVoucharData(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError(null);
    setSuccess(null);

    // जेव्हा payment source बदलतो
    if (name === "paymentSource") {
      setFormData((prev) => ({ ...prev, bankId: "" })); // Reset bank selection
      setSourceAccountBalance(0);
    }

    // जेव्हा बँक निवडतात
    if (name === "bankId" && formData.paymentSource === "bank") {
      const bank = bankAccounts.find((f) => f.id === Number(value));
      if (bank) {
        calculateSourceBalance(bank.custId?.custId, "bank");
      }
    }
  };

  const calculateSourceBalance = async (custId, sourceType) => {
    const token = sessionStorage.getItem("token");
    if (!token) {
      setError(
        t("expenseForm.tokenNotFound", "Authentication token not found")
      );
      return;
    }

    const decodedToken = jwtDecode(token);
    const udiseNo = decodedToken?.udiseNo;
    try {
      const datas = await apiService.getdata(`generalledger/${udiseNo}`);

      const opnBalance = (datas.data || []).find(
        (b) =>
          b.entryType === "Opening Balance" &&
          (b.custId && Number(b.custId.custId)) === Number(custId)
      );

      if (!opnBalance) {
        setSourceAccountBalance(0);
        return;
      }

      // Credit transactions (money coming in)
      const creditTransactions = (datas.data || []).filter(
        (b) =>
          (b.entryType === "Bank Receipt" ||
            b.entryType === "Cash Receipt" ||
            b.entryType === "Contra Payment" ||
            b.entryType === "Expense Payment") &&
          (b.custId && Number(b.custId.custId)) === Number(custId)
      );

      // Debit transactions (money going out)
      const debitTransactions = (datas.data || []).filter(
        (b) =>
          (b.entryType === "Bank Payment" ||
            b.entryType === "Cash Payment" ||
            b.entryType === "Expense Payment" ||
            b.entryType === "Contra Payment") &&
          (b.custId && Number(b.custId.custId)) === Number(custId)
      );

      let creditAmount = 0;
      let debitAmount = 0;

      creditTransactions.forEach((t) => (creditAmount += t.drAmt || 0));
      debitTransactions.forEach((t) => (debitAmount += t.crAmt || 0));

      // For assets (Bank/Cash), balance = Opening + Credits - Debits
      const balance = (opnBalance.drAmt || 0) + creditAmount - debitAmount;
      setSourceAccountBalance(balance);
    } catch (error) {
      console.error("Error calculating source balance:", error);
      setSourceAccountBalance(0);
    }
  };

  const handleExpenseHeadChange = (e) => {
    const expenseId = e.target.value;
    const selectedExpense = expenseHeads.find(
      (p) => p.custId === parseInt(expenseId)
    );

    if (selectedExpense) {
      setSelectedExpenseHead(selectedExpense);
      setFormData((prev) => ({
        ...prev,
        custId: expenseId,
        headId: selectedExpense.headId?.headId || "",
        subheadId: selectedExpense.subheadId?.subheadId || "",
      }));
    } else {
      setSelectedExpenseHead(null);
      setFormData((prev) => ({
        ...prev,
        custId: expenseId,
        headId: "",
        subheadId: "",
      }));
    }
  };
  const handlePaymentSourceChange = (e) => {
    const source = e.target.value;
    setFormData((prev) => ({
      ...prev,
      paymentSource: source,
      bankId: "",
    }));

    if (source === "cash" && cashAccount) {
      calculateSourceBalance(cashAccount.custId, "cash");
    } else {
      setSourceAccountBalance(0);
    }
  };

  const validateForm = () => {
    const requiredFields = {
      paymentSource: "पेमेंट स्रोत",
      custId: "खर्च मुख्य",
      amount: "रक्कम",
      narr: "वर्णन",
    };

    // If bank is selected, bankId is required
    if (formData.paymentSource === "bank") {
      requiredFields.bankId = "बँक खाते";
    }

    for (const [field, label] of Object.entries(requiredFields)) {
      if (!formData[field] || formData[field] === "") {
        setError(`${label} ${t("expenseForm.required", "Required")}`);
        return false;
      }
    }

    if (parseFloat(formData.amount) <= 0) {
      setError(
        t(
          "expenseForm.amountGreaterThanZero",
          "Amount must be greater than zero"
        )
      );
      return false;
    }

    // Check if sufficient balance
    if (parseFloat(formData.amount) > sourceAccountBalance) {
      // setError("अपुरी शिल्लक! रक्कम उपलब्ध शिल्लकपेक्षा जास्त आहे");
      if (!editMode) {
        Swal.fire({
          icon: "error",
          title: "Failed",
          text: t(
            "expenseForm.insufficientBalance",
            "Insufficient balance! Amount exceeds available balance"
          ),
        });
      }
      handleClear();
      return false;
    }

    return true;
  };

  // const handleEditClick = async (data) => {
  //   console.log("Editing data:", data);

  //   const paymentBy = generalLeadger.filter(
  //     (g) => g.entryNo === data.entryNo && g.entryType === data.tranType
  //   );

  //   const singalePaymentBy = paymentBy.find(
  //     (p) => p.subheadId?.subheadId !== data.subheadId?.subheadId
  //   );

  //   let paymentSource = "";
  //   let bankId = "";

  //   if (singalePaymentBy?.custId?.custName === "Cash In Hand") {
  //     paymentSource = "cash";
  //   } else {
  //     paymentSource = "bank";
  //     const bankAccount = bankAccounts.find(
  //       (b) => b.custId?.custId === singalePaymentBy?.custId?.custId
  //     );
  //     bankId = bankAccount?.id || "";
  //   }

  //   console.log("Payment source:", paymentSource, "Bank ID:", bankId);

  //   // Set form data for editing
  //   setFormData({
  //     createDate: data.createDate || new Date().toISOString().split("T")[0],
  //     entryDate: data.entryDate || new Date().toISOString().split("T")[0],
  //     custId: data.subheadId?.subheadId || "",
  //     tranType: "Expense",
  //     amount: data.amount || "",
  //     narr: data.narr || "",
  //     paymentSource: paymentSource,
  //     bankId: bankId,
  //     schoolUdise: data.schoolUdise?.udiseNo || data.schoolUdise || "",
  //     year: data.year || "",
  //     billNo: data.billNo || "",
  //     headId: data.headId || data.subheadId?.headId?.headId || "",
  //     subheadId: data.subheadId || "",
  //     expenseCategory: data.expenseCategory || "",
  //   });

  //   // Set the selected expense head
  //   const selectedHead = expenseHeads.find(
  //     (head) => head.subheadId === data.subheadId?.subheadId
  //   );
  //   setSelectedExpenseHead(selectedHead || null);

  //   // Calculate source balance for the payment account
  //   if (paymentSource === "cash" && cashAccount) {
  //     calculateSourceBalance(cashAccount.custId, "cash");
  //   } else if (paymentSource === "bank" && bankId) {
  //     const selectedBank = bankAccounts.find((b) => b.id === Number(bankId));
  //     if (selectedBank) {
  //       calculateSourceBalance(selectedBank.custId?.custId, "bank");
  //     }
  //   }

  //   setEditMode(true);
  //   setEditId(data.entryNo);

  //   // Scroll to form for better UX
  //   window.scrollTo({ top: 0, behavior: "smooth" });
  // };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: t("expenseForm.deleteConfirmTitle", "Are you sure?"),
      text: t(
        "expenseForm.deleteConfirmText",
        "This record will be permanently deleted!"
      ),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t("expenseForm.deleteConfirmButton", "Yes, delete"),
      cancelButtonText: t("expenseForm.deleteCancelButton", "Cancel"),
    });

    if (!result.isConfirmed) return;

    try {
      await apiService.deleteById(`expensesvouchar/${id}`);
      Swal.fire(
        t("expenseForm.deletedTitle", "Deleted!"),
        t("expenseForm.deletedMessage", "Record has been deleted."),
        "success"
      );
      fetchInitialData();
      loadexpenseVoucharData();
    } catch (err) {
      Swal.fire("Error", "Delete failed", "error");
      console.error(err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      // Prepare JSON data object
      const jsonData = {
        amount: formData.amount,
        entryDate: formData.entryDate,
        subheadId: parseInt(formData.custId),
        narr: formData.narr,
        billNo: formData.billNo || "",
        schoolUdise: formData.schoolUdise,
        year: formData.year,
      };

      // Find head ID
      const head = expenseHeads.find(
        (party) => party.subheadId === Number(formData.custId)
      );

      if (head) {
        jsonData.headId = head.headId.headId;
      }

      // Set source account details based on payment source
      if (formData.paymentSource === "cash" && cashAccount) {
        jsonData.custId = cashAccount.custId;
        jsonData.tranType = "Expense Payment";
      } else if (formData.paymentSource === "bank") {
        const selectedBank = bankAccounts.find(
          (b) => b.id === Number(formData.bankId)
        );
        // return console.log(selectedBank);

        if (selectedBank && selectedBank.custId) {
          jsonData.custId = selectedBank.custId.custId;
          jsonData.tranType = "Expense Payment";
        }
      }

      console.log(jsonData, "json data");

      let response;
      if (editMode && editId) {
        response = await apiService.put(`expensesvouchar/${editId}`, jsonData);
        Swal.fire(
          "Success",
          t("expenseForm.editSuccess", "Expense edited successfully!"),
          "success"
        );
      } else {
        response = await apiService.post("expensesvouchar/", jsonData);
        Swal.fire(
          "Success",
          t("expenseForm.addSuccess", "Expense recorded successfully!"),
          "success"
        );
      }

      // setSuccess(`खर्च ${isEditMode ? "अपडेट" : "नोंदवला"} यशस्वीरीत्या झाला!`);

      if (!isEditMode) {
        setFormData((prev) => ({
          ...initialFormData,
          createDate: new Date().toISOString().split("T")[0],
          entryDate: new Date().toISOString().split("T")[0],
          schoolUdise: prev.schoolUdise,
        }));
        setSelectedExpenseHead(null);
        setSourceAccountBalance(0);
      }
    } catch (err) {
      console.error("सबमिट त्रुटी:", err);
      setError(
        ` ${t("expenseForm.operationFailed", "Operation failed:")} ${
          err.response?.data?.message || err.message
        }`
      );
    } finally {
      setLoading(false);
      loadexpenseVoucharData();
    }
  };

  const handleClear = () => {
    const currentUdise = formData.schoolUdise;
    setFormData({
      ...initialFormData,
      createDate: new Date().toISOString().split("T")[0],
      entryDate: new Date().toISOString().split("T")[0],
      schoolUdise: currentUdise,
    });
    setSelectedExpenseHead(null);
    setSourceAccountBalance(0);
    setError(null);
    setSuccess(null);
  };

  const formatDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  };

  if (loading && !isEditMode) {
    return (
      <div className="text-center p-5">
        <div className="spinner-border"></div>
        <p>{t("expenseForm.loadingForm", "Loading form...")}</p>
      </div>
    );
  }

  return (
    <div className="container-fluid py-4">
      <div className="row mb-3">
        <div className="col-12">
          <h3>
            {isEditMode
              ? t("expenseForm.heading", "Edit Expense")
              : t("expenseForm.headingNew", "Add New Expense")}
          </h3>
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb">
              <li className="breadcrumb-item">
                <Link to="/clerk/dashboard">
                  {t("expenseForm.breadcrumbTransactions", "Transactions")}
                </Link>
              </li>
              <li className="breadcrumb-item active" aria-current="page">
                {isEditMode ? t("expenseForm.breadcrumbEdit", "Edit") : "New"}{" "}
                {t("expenseForm.breadcrumbNew", "Expense")}
              </li>
            </ol>
          </nav>
        </div>
      </div>

      {error && (
        <div
          className="alert alert-danger alert-dismissible fade show"
          role="alert"
        >
          {error}
          <button
            type="button"
            className="btn-close"
            onClick={() => setError(null)}
          ></button>
        </div>
      )}

      {success && (
        <div
          className="alert alert-success alert-dismissible fade show"
          role="alert"
        >
          {success}
          <button
            type="button"
            className="btn-close"
            onClick={() => setSuccess(null)}
          ></button>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h5 className="mb-0">
            <Receipt size={20} className="me-2" />
            {t("expenseForm.enterDetails", "Enter Expense Details")}
          </h5>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            {/* Date and Payment Source Section */}
            <div className="mb-4 bg-light p-3 rounded">
              <h5 className="border-bottom pb-2 mb-3 fw-bold">
                <Calendar size={16} className="me-2" />
                {t("expenseForm.dateAndSource", "Date & Payment Source")}
              </h5>
              <div className="row g-3 mb-3">
                <div className="col-md-3">
                  <label htmlFor="entryDate" className="form-label">
                    {t("expenseForm.entryDate", "Entry Date *")}
                  </label>
                  <input
                    type="date"
                    id="entryDate"
                    name="entryDate"
                    className="form-control"
                    value={formData.entryDate}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className="col-md-4">
                  <label htmlFor="paymentSource" className="form-label">
                    {t("expenseForm.paymentSource", "Payment Source *")}
                  </label>
                  <select
                    id="paymentSource"
                    name="paymentSource"
                    className="form-select"
                    value={formData.paymentSource}
                    onChange={handlePaymentSourceChange}
                    required
                  >
                    <option value="">
                      {t("expenseForm.selectSource", "Select Source")}
                    </option>
                    <option value="cash">
                      {t("expenseForm.cashInHand", "Cash in Hand")}
                    </option>
                    <option value="bank">
                      {t("expenseForm.bankAccount", "Bank Account")}
                    </option>
                  </select>
                </div>
                {formData.paymentSource === "bank" && (
                  <div className="col-md-5">
                    <label htmlFor="bankId" className="form-label">
                      {t("expenseForm.bankAccountLabel", "Bank Account")}
                    </label>
                    <select
                      id="bankId"
                      name="bankId"
                      className="form-select"
                      value={formData.bankId}
                      onChange={handleInputChange}
                      required
                    >
                      <option value="">
                        {t(
                          "expenseForm.selectBankAccount",
                          "Select Bank Account"
                        )}
                      </option>
                      {bankAccounts.map((bank) => (
                        <option key={bank.id} value={bank.id}>
                          {bank.bankname} - {bank.accountno}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="col-md-3">
                  <label className="form-label">
                    {t("expenseForm.availableBalance", "Available Balance")}
                  </label>
                  <input
                    type="number"
                    className="form-control bg-light"
                    value={sourceAccountBalance}
                    readOnly
                    disabled
                  />
                </div>
              </div>
            </div>

            {/* Expense Details Section */}
            <div className="mb-4 bg-light p-3 rounded">
              <h5 className="border-bottom pb-2 mb-3 fw-bold">
                <Tag size={16} className="me-2" />
                {t("expenseForm.expenseDetailsHeader", "Expense Details")}
              </h5>
              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label htmlFor="custId" className="form-label">
                    {t("expenseForm.expenseHeadLabel", "Expense Head *")}
                  </label>
                  <select
                    id="custId"
                    name="custId"
                    className="form-select"
                    value={formData.custId}
                    onChange={handleExpenseHeadChange}
                    required
                  >
                    <option value="">
                      {t(
                        "expenseForm.selectExpenseHead",
                        "Select Expense Head"
                      )}
                    </option>
                    {expenseHeads.map((expense) => (
                      <option key={expense.subheadId} value={expense.subheadId}>
                        {expense.subheadName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Amount and Details Section */}
            <div className="mb-4 bg-light p-3 rounded">
              <h5 className="border-bottom pb-2 mb-3 fw-bold">
                <DollarSign size={16} className="me-2" />
                {t("expenseForm.amountAndDetailsHeader", "Amount & Details")}
              </h5>
              <div className="row g-3 mb-3">
                <div className="col-md-4">
                  <label htmlFor="amount" className="form-label">
                    {t("expenseForm.amountLabel", "Amount *")}
                  </label>
                  <input
                    type="number"
                    id="amount"
                    name="amount"
                    className="form-control"
                    value={formData.amount}
                    onChange={handleInputChange}
                    placeholder="0.00"
                    step="0.01"
                    min="0.01"
                    required
                  />
                </div>
                {/* <div className="col-md-4">
                  <label htmlFor="billNo" className="form-label">
                    बिल/व्हाउचर नंबर
                  </label>
                  <input
                    type="text"
                    id="billNo"
                    name="billNo"
                    className="form-control"
                    value={formData.billNo}
                    onChange={handleInputChange}
                    placeholder="उदा., INV-001"
                  />
                </div> */}
                <div className="col-md-8">
                  <label htmlFor="narr" className="form-label">
                    {t("expenseForm.narrationLabel", "Description / Purpose *")}
                  </label>
                  <input
                    type="text"
                    id="narr"
                    name="narr"
                    className="form-control"
                    value={formData.narr}
                    onChange={handleInputChange}
                    placeholder={t(
                      "expenseForm.amountPlaceholder",
                      "e.g., Office stationery purchase"
                    )}
                    required
                  />
                </div>
              </div>
            </div>

            {selectedExpenseHead && (
              <div className="row g-3 mb-3">
                <div className="col-12">
                  <div className="alert alert-info">
                    <strong>
                      {t(
                        "expenseForm.selectedExpenseHeadDetails",
                        "Selected Expense Head Details:"
                      )}
                    </strong>
                    <br />
                    {t("expenseForm.nameLabel", "Name")}{" "}
                    {selectedExpenseHead.custName}
                    <br />
                    {selectedExpenseHead.headId &&
                      `${t("expenseForm.headLabel", "Head:")} ${
                        selectedExpenseHead.headId.headName
                      }`}
                    <br />
                    {selectedExpenseHead.subheadId &&
                      `${t("expenseForm.subheadLabel", "Subhead:")} ${
                        selectedExpenseHead.subheadId.subheadName
                      }`}
                  </div>
                </div>
              </div>
            )}

            <div className="d-flex gap-2 mt-4">
              <button
                type="submit"
                className="btn btn-danger"
                disabled={loading}
              >
                <Plus size={16} className="me-1" />
                {loading
                  ? isEditMode
                    ? t("expenseForm.updating", "Updating..")
                    : t("expenseForm.saving", "Saving...")
                  : isEditMode
                  ? t("expenseForm.updateButton", "Update Expense")
                  : t("expenseForm.saveButton", "Save Expense")}
              </button>
              <button
                type="button"
                className="btn btn-info"
                disabled={loading || !formData.amount}
              >
                <FileText size={16} className="me-1" />{" "}
                {t("expenseForm.printVoucher", "Print Voucher")}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleClear}
                disabled={loading}
              >
                <XCircle size={16} className="me-1" />
                {t("expenseForm.clearButton", "Clear")}
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className="card mt-5">
        <div className="card-header">
          <h3 className="mt-4 text-center fw-bold text-primary">
            {t("expenseForm.tablecashReceiptsHeading", "Expenses Entries")}
          </h3>
        </div>

        <table className="table table-bordered mt-2">
          <thead>
            <tr>
              <th>{t("expenseForm.tableDate", "Date")}</th>
              <th>{t("expenseForm.tableCustomer", "Customer")}</th>
              <th>{t("expenseForm.tableAmount", "Amount")}</th>
              <th>{t("expenseForm.tableNarration", "Narration")}</th>
              <th>{t("expenseForm.tableAction", "Action")}</th>
            </tr>
          </thead>

          <tbody>
            {expensesVoucharData.map((r) => (
              <tr key={r.entryNo}>
                <td>{formatDate(r.entryDate)}</td>
                <td>{r.subheadId?.subheadName}</td>
                <td>{r.amount}</td>
                <td>{r.narr}</td>
                <td>
                  {/* <button
                    className="btn btn-sm btn-primary"
                    onClick={() => handleEditClick(r)}
                  >
                    {t("expenseForm.editButton", "Edit")}
                  </button> */}

                  <button
                    className="px-2 py-1 mx-1 btn btn-sm btn-danger"
                    onClick={() => handleDelete(r.entryNo)}
                  >
                    {t("expenseForm.deleteButton", "Delete")}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ExpenseForm;
