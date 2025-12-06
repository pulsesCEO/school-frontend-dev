// src/components/account/Transactions/Forms/ContraPaymentForm.js

import React, { useState, useEffect } from "react";
import { Plus, FileText, XCircle, Landmark, Repeat } from "lucide-react";
import { data, Link, useNavigate } from "react-router-dom";
import apiService from "../../services/api.service";
import { jwtDecode } from "jwt-decode";
import Swal from "sweetalert2";
import { BiIdCard } from "react-icons/bi";
import { useLanguage } from "../../services/LanguageContext";

// Initial form state for Contra Entry
const initialFormData = {
  createDate: new Date().toISOString().split("T")[0],
  entryDate: new Date().toISOString().split("T")[0],
  tranType: "Contra",
  amount: "",
  narr: "",
  schoolUdise: "",
  img: null,
  billNo: "",
  payerAccountId: "", // From Account
  receiverAccountId: "", // To Account
  year: "",
};

const ContraPaymentForm = ({ isEditMode = false, transactionId = null }) => {
  const [formData, setFormData] = useState(initialFormData);
  const [contraAccounts, setContraAccounts] = useState([]); // Unified list for Cash & Bank accounts
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [payerBalance, setPayerBalance] = useState(0);
  const [receiverBalance, setReceiverBalance] = useState(0);
  const [contraPaymentList, setContraPaymentList] = useState([]);
  const staffId = jwtDecode(sessionStorage.getItem("token"))?.id;
  const schoolUdise = jwtDecode(sessionStorage.getItem("token"))?.udiseNo;
  const [generalLeadgerData, setGeneralLeadgerData] = useState();
  const navigate = useNavigate();
  const { t } = useLanguage();

  const fetchAccountBalance = async (
    subheadId,
    head,
    isBankAccount = false
  ) => {
    const datas = await apiService.getdata(`generalledger/${schoolUdise}`);
    setGeneralLeadgerData(datas.data);
    const opnNBalance = (datas.data || []).find(
      (b) =>
        b.entryType === "Opening Balance" &&
        (b.custId && Number(b.custId.custId)) === Number(subheadId)
    );

    console.log(datas.data);
    console.log(subheadId);

    const transBalance = (datas.data || []).filter(
      (b) =>
        (b.entryType === "Cash Receipt" ||
          b.entryType === "Bank Receipt" ||
          b.entryType === "Contra Payment" ||
          b.entryType === "Expense Payment") &&
        (b.custId && Number(b.custId.custId)) === Number(subheadId)
    );
    console.log("transaction balance 2", transBalance);

    const transBalance2 = (datas.data || []).filter(
      (b) =>
        (b.entryType === "Cash Payment" ||
          b.entryType === "Bank Payment" ||
          b.entryType === "Contra Payment" ||
          b.entryType === "Expense Payment") &&
        (b.custId && Number(b.custId.custId)) === Number(subheadId)
    );
    console.log("transaction balance 2", transBalance2);

    if (head === "Liabilities") {
      const transBalance = (datas.data || []).filter(
        (b) =>
          (b.entryType === "Contra Payment" ||
            b.entryType === "Expense Payment" ||
            b.entryType === "Bank Payment" ||
            b.entryType === "Bank Reciept") &&
          (b.custId && Number(b.custId.custId)) === Number(subheadId)
      );
      console.log("transaction balance 2", transBalance);

      const transBalance2 = (datas.data || []).filter(
        (b) =>
          (b.entryType === "Contra Payment" ||
            b.entryType === "Expense Payment" ||
            b.entryType === "Bank Payment" ||
            b.entryType === "Bank Reciept") &&
          (b.custId && Number(b.custId.custId)) === Number(subheadId)
      );

      let trans = 0;
      transBalance2.map((a) => (trans += a.crAmt));
      console.log(trans);
      let transactionAmt = 0;
      transBalance.map((a) => (transactionAmt += a.drAmt));

      const openingCr = opnNBalance?.crAmt || 0;

      const amt = openingCr + trans - transactionAmt;
      return amt;
    }
    let trans = 0;
    transBalance2.map((a) => (trans += a.crAmt));
    console.log(trans);
    let transactionAmt = 0;
    transBalance.map((a) => (transactionAmt += a.drAmt));
    const openingDr = opnNBalance?.drAmt || 0;
    const amt = openingDr + transactionAmt - trans;
    return amt;
  };

  const loadContraPayment = async () => {
    try {
      const rep = await apiService.getdata(
        `contrapayment/contra/all/${schoolUdise}`
      );
      setContraPaymentList(rep.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    const fetchInitialData = async () => {
      setLoading(true);
      try {
        const token = sessionStorage.getItem("token");
        if (!token) throw new Error("Authentication token not found");

        const decodedToken = jwtDecode(token);
        const udiseNo = decodedToken?.udiseNo;
        if (!udiseNo) throw new Error("UDISE number not found in token");

        setFormData((prev) => ({ ...prev, schoolUdise: udiseNo }));

        const [banksResponse, partiesResponse] = await Promise.all([
          apiService.getbyid("bank/byudiseno/", udiseNo),
          apiService.getbyid("customermaster/getcustomersbyudise/", udiseNo),
        ]);

        const allParties = partiesResponse.data || [];
        const allBanks = banksResponse.data || [];

        const unifiedAccounts = [];

        // Add Cash In Hand account
        const cashAccount = allParties.find(
          (p) => p.custName.toLowerCase() === "cash in hand"
        );
        if (cashAccount) {
          unifiedAccounts.push({
            id: cashAccount.custId,
            name: "Cash In Hand",
            subheadId: cashAccount.subheadId?.subheadId,
            type: "cash",
            headId: cashAccount.headId.headId,
            headName: cashAccount.headId.bookSideMaster.booksideName,
          });
        } else {
          Swal.fire({
            icon: "error",
            title: "Oops...",
            text: t(
              "contramaster.balsheetentry",
              "Make sure the balance sheet entry in the general ledger or Cash In Hand customer is in your system!"
            ),
          });
          navigate("/clerk/dashboard");
          return;
        }
        console.log(cashAccount);

        // Add Bank accounts
        allBanks.forEach((bank) => {
          if (bank.custId && bank.custId.custId) {
            unifiedAccounts.push({
              id: bank.custId.custId,
              name: `${bank.bankname} - ${bank.accountno}`,
              subheadId: bank.custId.custId,
              type: "bank",
              headId: bank.headId.headId,
              headName: bank.headId.bookSideMaster.booksideName,
            });
          }
        });

        setContraAccounts(unifiedAccounts);
        setYear();

        if (isEditMode && transactionId) {
          console.log("Edit mode for contra is not fully implemented yet.");
        }
      } catch (err) {
        console.error("Error fetching initial data:", err);
        setError(`Failed to load initial data: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };

    fetchInitialData();
    loadContraPayment();
  }, [isEditMode, transactionId]);

  const setYear = () => {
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
    if (calculatefinancialYear) {
      setFormData((prev) => ({ ...prev, year: calculatefinancialYear() }));
    }
  };

  const handleAccountChange = async (e) => {
    const { name, value } = e.target;
    setError(null);

    const selectedAccount = contraAccounts.find(
      (acc) => acc.id === parseInt(value)
    );

    if (name === "payerAccountId") {
      setFormData((prev) => ({
        ...prev,
        payerAccountId: value,
        receiverAccountId: "",
      }));
      setReceiverBalance(0);

      if (selectedAccount) {
        const balance = await fetchAccountBalance(
          selectedAccount.subheadId,
          selectedAccount.headName,
          selectedAccount.type === "bank"
        );
        setPayerBalance(balance);
      } else {
        setPayerBalance(0);
      }
    } else if (name === "receiverAccountId") {
      setFormData((prev) => ({ ...prev, [name]: value }));

      if (selectedAccount) {
        const balance = await fetchAccountBalance(
          selectedAccount.subheadId,
          selectedAccount.headName,
          selectedAccount.type === "bank"
        );
        setReceiverBalance(balance);
      } else {
        setReceiverBalance(0);
      }
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError(null);
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFormData((prev) => ({ ...prev, img: e.target.files[0] }));
    }
  };

  const validateForm = () => {
    if (!formData.payerAccountId) {
      setError(t("contramaster.fromacc", "From Account is required"));
      return false;
    }
    if (!formData.receiverAccountId) {
      setError(t("contramaster.toacc", "To Account is required"));
      return false;
    }
    if (formData.payerAccountId === formData.receiverAccountId) {
      setError(
        t(
          "contramaster.accdonr&recp",
          "The account of the donor and the recipient must be separate."
        )
      );
      return false;
    }
    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      setError(
        t("contramaster.grethanzero", "Amount must be greater than zero.")
      );
      return false;
    }
    if (!formData.narr) {
      setError(t("contramaster.decs&purp", "Description/Purpose is required."));
      return false;
    }

    // Check if both accounts are of same type (cash-to-cash not allowed)
    const payer = contraAccounts.find(
      (acc) => acc.id === parseInt(formData.payerAccountId)
    );
    const receiver = contraAccounts.find(
      (acc) => acc.id === parseInt(formData.receiverAccountId)
    );

    if (
      payer &&
      receiver &&
      payer.type === "cash" &&
      receiver.type === "cash"
    ) {
      setError(
        t(
          "contramaster.cashtocash",
          "Cash to cash transactions are not possible."
        )
      );
      return false;
    }

    if (payerBalance < parseFloat(formData.amount)) {
      Swal.fire(
        "Warning",
        "Transaction amount exceeds the available balance in the payer account.",
        "warning"
      );
      // return false; // Uncomment to block submission
    }
    return true;
  };

  const formatDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  };

  // const handleEditClick = async (data) => {
  //   const leagderData=
  //   setFormData({
  //     createDate: data.createDate || "",
  //     entryDate: data.entryDate || "",
  //     tranType: "Contra",
  //     amount: data.amount || "",
  //     narr: data.narr || "",
  //     schoolUdise: "",
  //     img: null,
  //     billNo: "",
  //     payerAccountId: data.subheadId.subheadId, // From Account
  //     receiverAccountId: "", // To Account
  //     year: data.year,
  //   });
  // };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: t("cashreceiptform.deleteConfirmTitle", "Are you sure?"),
      text: t(
        "cashreceiptform.deleteConfirmText",
        "This record will be permanently deleted!"
      ),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t(
        "cashreceiptform.deleteConfirmButton",
        "Yes, delete"
      ),
      cancelButtonText: t("cashreceiptform.deleteCancelButton", "Cancel"),
    });

    if (!result.isConfirmed) return;

    try {
      await apiService.deleteById(`contrapayment/${id}`);
      Swal.fire(
        t("cashreceiptform.deletedTitle", "Deleted!"),
        t("cashreceiptform.deletedMessage", "Record has been deleted."),
        "success"
      );
      fetchAccountBalance();
      loadContraPayment(); // refresh list
    } catch (err) {
      Swal.fire("Error", "Delete failed", "error");
      console.error(err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!validateForm()) return;

    setLoading(true);
    try {
      const formDataToSend = new FormData();

      const payerAccount = contraAccounts.find(
        (acc) => acc.id === parseInt(formData.payerAccountId)
      );
      const receiverAccount = contraAccounts.find(
        (acc) => acc.id === parseInt(formData.receiverAccountId)
      );

      if (!payerAccount || !receiverAccount) {
        throw new Error("Invalid payer or receiver account selected.");
      }

      // Add all form data except files and account IDs
      Object.keys(formData).forEach((key) => {
        if (
          !["img", "payerAccountId", "receiverAccountId"].includes(key) &&
          formData[key]
        ) {
          formDataToSend.append(key, formData[key]);
        }
      });

      // Add account-specific fields
      formDataToSend.append("subhead", receiverAccount.subheadId); // Debit Receiver
      formDataToSend.append("mainSubHead", payerAccount.subheadId); // Credit Payer
      formDataToSend.append("entryType", "Contra Payment");
      formDataToSend.append("udiseNo", formData.schoolUdise);
      formDataToSend.append("headid", receiverAccount.headId);
      formDataToSend.append("mainHeadId", payerAccount.headId);
      formDataToSend.append("amount", formData.amount);
      formDataToSend.append("staffId", staffId);
      formDataToSend.append("entrydate", formData.entryDate);
      formDataToSend.append("mainBookside", payerAccount.headName);
      formDataToSend.append("subBookside", receiverAccount.headName);
      if (formData.img) {
        formDataToSend.append("img", formData.img);
      }

      const balance = await fetchAccountBalance(
        payerAccount.subheadId,
        payerAccount.headId
      );

      if (formData.amount > balance) {
        Swal.fire({
          icon: "error",
          title: t("contramaster.payfailed", "Payment failed..."),
          text: t(
            "contramaster.notenoughbal",
            "There is not enough balance available for the selected party. Please check the amount!"
          ),
        });
        handleClear();
        return;
      }

      await apiService.post("contrapayment/", formDataToSend);
      Swal.fire(
        t(
          "contramaster.savesucess",
          "Successful, transaction successfully saved!"
        ),
        "success"
      );
      loadContraPayment();
      handleClear();
    } catch (err) {
      console.error("Submission Error:", err);
      setError(
        `Operation Failed: ${err.response?.data?.message || err.message}`
      );
    } finally {
      setLoading(false);
      setYear();
    }
  };

  const handleClear = () => {
    const currentUdise = formData.schoolUdise;
    setFormData({ ...initialFormData, schoolUdise: currentUdise });
    setPayerBalance(0);
    setReceiverBalance(0);
    setError(null);
    setYear();
  };

  // Get filtered receiver accounts (exclude payer account and cash if payer is cash)
  const getReceiverAccounts = () => {
    if (!formData.payerAccountId) return contraAccounts;

    const payer = contraAccounts.find(
      (acc) => acc.id === parseInt(formData.payerAccountId)
    );
    if (!payer) return contraAccounts;

    return contraAccounts.filter(
      (acc) =>
        acc.id !== parseInt(formData.payerAccountId) &&
        (payer.type === "bank" || acc.type === "bank") // Allow cash-to-bank or bank-to-anything
    );
  };

  return (
    <div className="container-fluid py-3">
      <div className="row mb-3">
        <div className="col-12">
          <h3>
            {isEditMode
              ? t("contramaster.editinteraction", "Edit interactions")
              : t("contramaster.newinteraction", "New interactions")}
          </h3>
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb">
              <li className="breadcrumb-item">
                <Link to="/account/transactions">
                  {t("contramaster.transcation", "transactions")}
                </Link>
              </li>
              <li className="breadcrumb-item active" aria-current="page">
                {isEditMode
                  ? t("contramaster.edit", "Edit")
                  : t("contramaster.new", "New")}{" "}
                {t("contramaster.recipro", "Reciprocity")}
              </li>
            </ol>
          </nav>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h5 className="mb-0">
            <Repeat size={20} className="me-2" />{" "}
            {t("contramaster.transcdetail", "Enter transaction details.")}
          </h5>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="row g-3 mb-3">
              <div className="col-md-4">
                <label htmlFor="entryDate" className="form-label">
                  {t("contramaster.entrydate", "Entry Date *")}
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
            </div>

            <div className="mb-4 bg-light p-3 rounded border">
              <div className="row g-3">
                <div className="col-md-6">
                  <label
                    htmlFor="payerAccountId"
                    className="form-label fw-bold"
                  >
                    From Account (देनार खाते) *
                  </label>
                  <select
                    id="payerAccountId"
                    name="payerAccountId"
                    className="form-select"
                    value={formData.payerAccountId}
                    onChange={handleAccountChange}
                    required
                  >
                    <option value="">
                      {t("contramaster.selectacc", "Select account")}
                    </option>
                    {contraAccounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name}
                      </option>
                    ))}
                  </select>
                  <label className="form-label mt-2">Current Balance</label>
                  <input
                    type="number"
                    className="form-control"
                    value={payerBalance}
                    readOnly
                    disabled
                  />
                </div>

                <div className="col-md-6">
                  <label
                    htmlFor="receiverAccountId"
                    className="form-label fw-bold"
                  >
                    To Account (घेणार खाते) *
                  </label>
                  <select
                    id="receiverAccountId"
                    name="receiverAccountId"
                    className="form-select"
                    value={formData.receiverAccountId}
                    onChange={handleAccountChange}
                    required
                    disabled={!formData.payerAccountId}
                  >
                    <option value="">
                      {t("contramaster.selectacc", "Select account")}
                    </option>
                    {getReceiverAccounts().map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name}
                      </option>
                    ))}
                  </select>
                  <label className="form-label mt-2">Current Balance</label>
                  <input
                    type="number"
                    className="form-control"
                    value={receiverBalance}
                    readOnly
                    disabled
                  />
                </div>
              </div>
            </div>

            <div className="mb-4 bg-light p-3 rounded border">
              <h5 className="border-bottom pb-2 mb-3 fw-bold">
                <BiIdCard className="me-2" />{" "}
                {t("contramaster.amtdue", "Amount due and other information")}
              </h5>
              <div className="row g-3">
                <div className="col-md-4">
                  <label htmlFor="amount" className="form-label">
                    {t("contramaster.amount", "amount *")}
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
                <div className="col-md-8">
                  <label htmlFor="narr" className="form-label">
                    {t("contramaster.descpAndpur", "Description/Purpose *")}
                  </label>
                  <input
                    type="text"
                    id="narr"
                    name="narr"
                    className="form-control"
                    value={formData.narr}
                    onChange={handleInputChange}
                    placeholder={t(
                      "contramaster.example",
                      "E.g., cash withdrawn from the bank"
                    )}
                    required
                  />
                </div>
                <div className="col-md-6">
                  <label htmlFor="img" className="form-label">
                    {t(
                      "contramaster.deposlip&copy",
                      "Deposit slip/receipt copy"
                    )}
                  </label>
                  <input
                    type="file"
                    id="img"
                    name="img"
                    className="form-control"
                    onChange={handleFileChange}
                    accept="image/*,application/pdf"
                  />
                  {formData.img && typeof formData.img === "object" && (
                    <small className="text-muted">
                      {t("contramaster.selected", "Selected :")}{" "}
                      {formData.img.name}
                    </small>
                  )}
                </div>
              </div>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}

            <div className="d-flex gap-2 mt-4">
              <button
                type="submit"
                className="btn btn-danger"
                disabled={loading}
              >
                <Plus size={16} className="me-1" />
                {loading
                  ? t("contramaster.saving", "Saving...")
                  : t("contramaster.savetransc", "Save the transaction")}
              </button>
              {/* <button
                type="button"
                className="btn btn-info"
                disabled={loading || !formData.amount}
              >
                <FileText size={16} className="me-1" />{" "}
                {t("contramaster.print", "Print vouchers")}
              </button> */}
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleClear}
                disabled={loading}
              >
                <XCircle size={16} className="me-1" />{" "}
                {t("contramaster.clear", "Clear")}
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className="card mt-5">
        <div className="card-header">
          <h3 className="mt-4 text-center fw-bold text-primary">
            {t("contramaster.tablecashReceiptsHeading", "Contra Payment")}
          </h3>
        </div>

        <table className="table table-bordered mt-2">
          <thead>
            <tr>
              <th>{t("contramaster.tableDate", "Date")}</th>
              <th>{t("contramaster.tableFromAccount", "From Account")}</th>
              <th>{t("contramaster.tableToAccount", "To Account")}</th>
              <th>{t("contramaster.tableAmount", "Amount")}</th>
              <th>{t("contramaster.tableNarration", "Narration")}</th>
              <th>{t("contramaster.tableAction", "Action")}</th>
            </tr>
          </thead>

          <tbody>
            {contraPaymentList.map((r) => (
              <tr key={r.entryNo}>
                <td>{formatDate(r.entryDate)}</td>
                <td>{r.custId?.custName}</td>
                <td>{r.generalLedgerEntry?.custId?.custName}</td>
                <td>{r.amount}</td>
                <td>{r.narr}</td>
                <td>
                  {/* <button
                    className="btn btn-sm btn-primary"
                    onClick={() => handleEditClick(r)}
                  >
                    {t("contramaster.editButton", "Edit")}
                  </button> */}

                  <button
                    className="px-2 py-1 mx-1 btn btn-sm btn-danger"
                    onClick={() => handleDelete(r.entryNo)}
                  >
                    {t("contramaster.deleteButton", "Delete")}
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

export default ContraPaymentForm;
