import React, { useState, useEffect } from "react";
import { Plus, FileText, XCircle } from "lucide-react";
import { data, Link } from "react-router-dom";
import apiService from "../../services/api.service";
import { jwtDecode } from "jwt-decode";
import { BiIdCard } from "react-icons/bi";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import { useLanguage } from "../../services/LanguageContext";

const initialFormData = {
  voucherNo: "",
  date: new Date().toISOString().split("T")[0],
  paidToId: "",
  paidToHead: "",
  paidToSubHead: "",
  amount: "",
  narration: "",
  creditAccountId: "CASH_IN_HAND",
  debitAccountId: "",
  remarks: "",
  year: "",
};

const CashPaymentForm = ({ isEditMode = false, transactionId = null }) => {
  const [mainHead, setMainHead] = useState({});
  const head = async () => {
    const headName = "Cash In Hand";
    const response = await apiService.getdata(
      `headmaster/getbyheadname/${headName}`
    );
  };
  const [formData, setFormData] = useState(initialFormData);
  const [debitAccounts, setDebitAccounts] = useState([]);
  const [parties, setParties] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [validationErrors, setValidationErrors] = useState({});
  const [currentBalance, setCurrentBalance] = useState(0);
  const [mainHeadBalance, setMainHeadBalance] = useState(0);
  const staffId = jwtDecode(sessionStorage.getItem("token"))?.id;
  const schoolUdise = jwtDecode(sessionStorage.getItem("token"))?.udiseNo;
  const [data, setData] = useState([]);
  const [paymentList, setPaymentList] = useState([]);
  const [editMode, setEditMode] = useState(false);
  const [editId, setEditId] = useState(null);
  const navigate = useNavigate();
  const { t } = useLanguage();

  const fetchCustomers = async () => {
    const response = await apiService.getdata(
      `customermaster/getcustomerbyheadname/Sundry%20Creditors/${schoolUdise}`
    );
    let selectedOpn = [];
    try {
      const opnBal = await apiService.getdata(`generalledger/${schoolUdise}`);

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
            "cashpayment.balsheetentry",
            "Make sure to enter the balance sheet entry in the general ledger or the Cash In Hand customer is in your system!"
          ),
        });
        navigate("/clerk/dashboard");
        return;
      }
    } catch (error) {
      console.error("Error fetching opening balances:", error.message || error);
    }

    const filtered = (response.data || []).filter((party) =>
      selectedOpn.includes(party.subheadId.subheadId)
    );

    setParties(filtered);
    const response1 = await apiService.getdata(
      `customermaster/getcustomerbyheadname/Cash%20In%20Hand/${schoolUdise}`
    );

    const recordedMain = (response1.data || []).find(
      (c) =>
        c.custName === "Cash In Hand" &&
        selectedOpn.includes(c.subheadId.subheadId)
    );
    if (recordedMain?.length == 0) {
      Swal.fire({
        icon: "error",
        title: "Oops...",
        text: t(
          "cashpayment.balsheetentry",
          "Make sure to enter the balance sheet entry in the general ledger or the Cash In Hand customer is in your system!"
        ),
      });
      navigate("/clerk/dashboard");
      return;
    }
    setMainHead({
      headName: recordedMain.custName,
      headId: recordedMain.headId.headId,
      subHeadId: recordedMain.custId,
    });
    const init = async () => {
      const datas = await apiService.getdata("generalledger/");

      const opnNBalance = (datas.data || []).find(
        (b) =>
          b.entryType === "Opening Balance" &&
          (b.custId && Number(b.custId.custId)) === Number(recordedMain.custId)
      );

      const transBalance = (datas.data || []).filter(
        (b) =>
          (b.entryType === "Cash Receipt" ||
            b.entryType === "Bank Reciept" ||
            b.entryType === "Contra Payment" ||
            b.entryType === "Expense Payment") &&
          (b.custId && Number(b.custId.custId)) === Number(recordedMain.custId)
      );

      const transBalance2 = (datas.data || []).filter(
        (b) =>
          (b.entryType === "Cash Payment" ||
            b.entryType === "Bank Payment" ||
            b.entryType === "Contra Payment" ||
            b.entryType === "Expense Payment") &&
          (b.custId && Number(b.custId.custId)) === Number(recordedMain.custId)
      );

      let trans = 0;
      transBalance2.map((a) => (trans += a.crAmt));
      console.log(transBalance2);

      let transactionAmt = 0;
      transBalance.map((a) => (transactionAmt += a.drAmt));
      const openingdr = opnNBalance?.drAmt || 0;
      const amt = openingdr + transactionAmt - trans;
      setMainHeadBalance(amt);
      console.log(amt);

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
    };

    init();
  };

  const fetchPaymentData = async () => {
    try {
      const res = await apiService.getdata(
        `cashpayment/getbyudise/${schoolUdise}`
      );
      console.log(res.data, "paymentdata");

      setPaymentList(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    head();
    const fetchInitialData = async () => {
      setLoading(true);
      try {
        const accountsData = [
          {
            id: "EXP_SAL",
            name: t("cashpayment.salexpense", "Salary expenses"),
          },
          {
            id: "EXP_RENT",
            name: t("cashpayment.rentalexpense", "Rental expenses"),
          },
          {
            id: "EXP_STAT",
            name: t("cashpayment.statioexpense", "Stationary expenses"),
          },
          { id: "AST_FURN", name: t("cashpayment.furniture", "Buy furniture") },
          {
            id: "LIAB_LOAN_REP",
            name: t("cashpayment.debrepay", "Debt repayment"),
          },
        ];
        setDebitAccounts(accountsData);

        const nextVoucher = `CP-${new Date()
          .getFullYear()
          .toString()
          .slice(-2)}${(new Date().getMonth() + 1)
          .toString()
          .padStart(2, "0")}-00${Math.floor(Math.random() * 100) + 1}`;
        if (!isEditMode) {
          setFormData((prev) => ({ ...prev, voucherNo: nextVoucher }));
        }
      } catch (err) {
        setError(
          `${t("cashpayment.diffloaddata", "Difficulty loading data")}: ${
            err.message
          }`
        );
      } finally {
        setLoading(false);
      }
    };
    fetchInitialData();
    fetchCustomers();
    fetchPaymentData();
  }, [isEditMode, transactionId]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setValidationErrors((prev) => ({ ...prev, [name]: null }));
    setError(null);
    setSuccess(null);
  };

  const handlePartyChange = (e) => {
    const partyId = e.target.value;
    const selectedParty = parties.find((p) => p.custId === Number(partyId));
    setFormData((prev) => ({
      ...prev,
      paidToId: partyId,
      paidToHead: selectedParty ? selectedParty.headId.headId : "",
      paidToSubHead: selectedParty ? selectedParty.subheadId.subheadId : "",
    }));

    const init = async (selectedParty) => {
      const datas = await apiService.getdata("generalledger/");

      console.log(datas.data);

      console.log(selectedParty);

      const opnNBalance = (datas.data || []).find(
        (b) =>
          b.entryType === "Opening Balance" &&
          (b.custId && Number(b.custId.custId)) === Number(selectedParty.custId)
      );
      console.log(opnNBalance);

      const transBalance = (datas.data || []).filter(
        (b) =>
          ["Cash Payment", "Bank Payment", "Journal Payment"].includes(
            b.entryType
          ) &&
          b.subhead &&
          Number(b.subhead.subheadId) ===
            Number(selectedParty.subheadId.subheadId)
      );

      let transactionAmt = 0;
      let trans = 0;
      transBalance.map((a) => (transactionAmt += a.drAmt));
      transBalance.map((c) => (trans += c.crAmt));

      const openingcr = opnNBalance?.crAmt || 0;

      const amt = openingcr + trans - transactionAmt;
      setCurrentBalance(amt);
    };
    init(selectedParty);
  };

  const handleEditClick = async (data) => {
    try {
      setFormData({
        voucherNo: data.voucherNo,
        date: data.entryDate?.split("T")[0] || "",
        paidToId: data.custId?.custId || "",
        paidToHead: data.headId?.headId || "",
        paidToSubHead: data.subheadId?.subheadId || "",
        amount: data.amount,
        narration: data.narr,
        creditAccountId: "CASH_IN_HAND",
        debitAccountId: data.debitAccountId || "",
        remarks: data.remarks || "",
        year: data.year || "",
      });

      // Load party balance when editing
      if (data.custId?.custId) {
        const selected = parties.find(
          (p) => Number(p.custId) === Number(data.custId.custId)
        );
        if (selected) handlePartyChange({ target: { value: selected.custId } });
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
      setEditMode(true);
      setEditId(data.entryNo);
    } catch (error) {
      console.error(error);
    }
  };

  const handleDelete = async (id) => {
    Swal.fire({
      title: t("cashpayment.deleteConfirmTitle", "Are you sure?"),
      text: t(
        "cashpayment.deleteConfirmText",
        "This record will be permanently deleted!"
      ),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t("cashpayment.deleteConfirmButton", "Yes, delete"),
      cancelButtonText: t("cashpayment.deleteCancelButton", "Cancel"),
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await apiService.deleteById(`cashpayment/${id}`);

          Swal.fire(
            t("cashpayment.deletedTitle", "Deleted!"),
            t("cashpayment.deletedMessage", "Record has been deleted."),
            "success"
          );
          fetchCustomers();
          fetchPaymentData(); // refresh table
        } catch (err) {
          Swal.fire("Error!", err.message, "error");
        }
      }
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setValidationErrors({});

    const errors = {};
    if (!formData.paidToId)
      errors.paidToId = t("cashpayment.selectparty", "Please select a party");
    if (!formData.amount || parseFloat(formData.amount) <= 0)
      errors.amount = t(
        "cashpayment.amountgret",
        "Amount must be greater than 0."
      );
    if (!formData.narration.trim())
      errors.narration = t(
        "cashpayment.detailexp",
        "Please write down the details of the expenses"
      );

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...formData,
        narr: formData.narration,
        headId: formData.paidToHead,
        subheadId: formData.paidToSubHead,
        schoolUdise,
        staffId,
        custId: formData.paidToId,
        amount: parseFloat(formData.amount),
        tranType: "Cash Payment",
        billType: "Cash Payment",
        entryDate: formData.date,
        createDate: formData.date,
        modifieDate: formData.date,
        mainHead: mainHead.headId,
        mainSubHead: mainHead.subHeadId,
        status: "cr", // ✅ because mainSubHead is being credited (Cash is going out)
      };

      if (formData.amount > mainHeadBalance) {
        Swal.fire({
          icon: "error",
          title: t("cashpayment.payfailed", "Payment failed..."),
          text: t(
            "cashpayment.noenoughbal",
            "There is not enough balance available for the selected party. Please check the amount!"
          ),
        });
        handleClear();
        setCurrentBalance(null);
        return;
      }

      if (editMode && editId) {
        await apiService.putdata("cashpayment/", payload, editId);
      } else {
        await apiService.postdata("cashpayment/", payload);
      }

      Swal.fire(
        t("cashpayment.savedsucess", "Successful", "Saved successfully!"),
        "success"
      );
      // setSuccess(`रोख पेमेंट यशस्वीरित्या जतन झाले! व्हाउचर नं.: ${formData.voucherNo}`);
      setCurrentBalance(null);
      // const nextVoucher = `CP-${new Date().getFullYear().toString().slice(-2)}${(new Date().getMonth() + 1).toString().padStart(2, '0')}-00${Math.floor(Math.random() * 100) + 1}`;
      setFormData({
        ...initialFormData,
        date: new Date().toISOString().split("T")[0],
      });
    } catch (err) {
      setError(
        `${t("cashpayment.opertionfailed", "Operation failed")}: ${err.message}`
      );
    } finally {
      setLoading(false);
      fetchCustomers();
      fetchPaymentData();
    }
  };

  const handleClear = () => {
    setFormData((prev) => ({
      ...initialFormData,
      date: new Date().toISOString().split("T")[0],
    }));
    setError(null);
    setSuccess(null);
    setEditMode(false);
    setEditId(null);
    setCurrentBalance(null);
    setValidationErrors({});
  };

  const formatDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  };

  return (
    <div className="container-fluid py-3">
      <h3>
        {editMode
          ? t("cashpayment.editcashpay", "Edit cash payments")
          : t("cashpayment.newcashpay", "New cash payments")}
      </h3>
      <nav aria-label="breadcrumb">
        <ol className="breadcrumb">
          <li className="breadcrumb-item">
            <Link to="/clerk/dashboard">
              {t("cashpayment.transcation", "Transactions")}
            </Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">
            {editMode
              ? t("cashpayment.edit", "Editing")
              : t("cashpayment.new", "New")}{" "}
            {t("cashpayment.cashpay", "Cash payment")}
          </li>
        </ol>
      </nav>

      {error && <div className="alert alert-danger">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card">
        <div className="card-header">
          <h5 className="mb-0">
            {t("cashpayment.cashpaydetails", "Cash payment details")}
          </h5>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="mb-4 bg-light p-3 rounded">
              <div className="row g-3 mb-3">
                <div className="col-md-4 float-end">
                  <label htmlFor="date" className="form-label">
                    {t("cashpayment.date", "Date *")}
                  </label>
                  <input
                    type="date"
                    id="date"
                    name="date"
                    className="form-control"
                    value={formData.date}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              </div>
            </div>
            <div className="mb-4 bg-light p-3 rounded">
              <h5 className="border-bottom pb-2 mb-3 fw-bold">
                <BiIdCard className="me-2" />
                {t("cashpayment.payeeaccinfo", "Payee Account Information")}
              </h5>
              <div className="row g-3 mb-3">
                <div className="col-md-4">
                  <label className="form-label">
                    {t("cashpayment.depoacc", "Deposit Account")}
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    value={mainHead.headName || ""}
                    readOnly
                    disabled
                  />
                </div>

                <div className="col-md-2">
                  <label className="form-label">
                    {t("cashpayment.accno", "Account no")}
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    value={mainHead.headId || ""}
                    name="headId"
                    readOnly
                    disabled
                  />
                </div>

                {editMode ? (
                  <div></div>
                ) : (
                  <div className="col-md-4">
                    <label className="form-label">
                      {t("cashpayment.currbal", "Current balance")}
                    </label>
                    <input
                      type="Number"
                      className="form-control"
                      value={mainHeadBalance ?? ""}
                      readOnly
                      disabled
                    />
                  </div>
                )}
              </div>
            </div>
            <div className="mb-4 bg-light p-3 rounded">
              <h5 className="border-bottom pb-2 mb-3 fw-bold">
                <BiIdCard className="me-2" />
                {t("cashpayment.recpaccinfo", "Recipient Account Information")}
              </h5>
              <div className="row g-3 mb-3">
                <div className="col-md-4">
                  <label htmlFor="paidToId" className="form-label">
                    {t("cashpayment.client", "Client *")}
                  </label>
                  <select
                    id="paidToId"
                    name="paidToId"
                    className={`form-select ${
                      validationErrors.paidToId ? "is-invalid" : ""
                    }`}
                    value={formData.paidToId || ""}
                    onChange={handlePartyChange}
                  >
                    <option value="">
                      {t("cashpayment.clientType", "Client type")}
                    </option>
                    {parties.map((p) => (
                      <option key={p.custId} value={p.custId || ""}>
                        {p.custName}
                      </option>
                    ))}
                  </select>
                  {validationErrors.paidToId && (
                    <div className="invalid-feedback">
                      {validationErrors.paidToId}
                    </div>
                  )}
                </div>
                <div className="col-md-2">
                  <label className="form-label">
                    {t("cashpayment.accno", "Account No.")}
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.paidToId || ""}
                    name="headId"
                    readOnly
                    disabled
                  />
                </div>
                {editMode ? (
                  <div></div>
                ) : (
                  <div className="col-md-4">
                    <label className="form-label">
                      {t("cashpayment.currbal", "Current balance")}
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      value={currentBalance || ""}
                      readOnly
                      disabled
                    />
                  </div>
                )}
              </div>
            </div>
            <div className="mb-4 bg-light p-3 rounded">
              <h5 className="border-bottom pb-2 mb-3 fw-bold">
                <BiIdCard className="me-2" />
                {t("cashpayment.amountdue", "Amount due and other information")}
              </h5>
              <div className="row g-3 mb-3">
                <div className="col-md-4">
                  <label htmlFor="amount" className="form-label">
                    {t("cashpayment.amount", "Amount *")}
                  </label>
                  <input
                    type="number"
                    id="amount"
                    name="amount"
                    className={`form-control ${
                      validationErrors.amount ? "is-invalid" : ""
                    }`}
                    value={formData.amount}
                    onChange={handleInputChange}
                    required
                  />
                  {validationErrors.amount && (
                    <div className="invalid-feedback">
                      {validationErrors.amount}
                    </div>
                  )}
                </div>

                <div className="col-md-8">
                  <label htmlFor="narration" className="form-label">
                    {t("cashpayment.expdetails", "Details of expenses")}{" "}
                  </label>
                  <input
                    type="text"
                    id="narration"
                    name="narration"
                    className={`form-control ${
                      validationErrors.narration ? "is-invalid" : ""
                    }`}
                    value={formData.narration}
                    onChange={handleInputChange}
                  />
                  {validationErrors.narration && (
                    <div className="invalid-feedback">
                      {validationErrors.narration}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="d-flex gap-2 mt-4">
              <button
                type="submit"
                className="btn btn-danger"
                disabled={loading}
              >
                <Plus size={16} className="me-1" />
                {loading
                  ? editMode
                    ? t("cashpayment.updating", "Updating...")
                    : t("cashpayment.saving", "Saving...")
                  : editMode
                  ? t("cashpayment.update", "Update")
                  : t("cashpayment.save", "Save")}
              </button>
              {/* <button
                type="button"
                className="btn btn-info"
                disabled={loading || !formData.amount}
              >
                <FileText size={16} className="me-1" />{" "}
                {t("cashpayment.printvouc", "Print voucher")}
              </button> */}
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleClear}
                disabled={loading}
              >
                <XCircle size={16} className="me-1" />{" "}
                {t("cashpayment.clear", "Clear")}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* -------------------------- */}

      <div className="card mt-5">
        <div className="card-header">
          <h3 className="mt-4 text-center fw-bold text-primary">
            {t("cashpayment.tablecashReceiptsHeading", "Cash Payements")}
          </h3>
        </div>

        <table className="table table-bordered mt-2">
          <thead>
            <tr>
              <th>{t("cashpayment.tableDate", "Date")}</th>
              <th>{t("cashpayment.tableCustomer", "Customer")}</th>
              <th>{t("cashpayment.tableAmount", "Amount")}</th>
              <th>{t("cashpayment.tableNarration", "Narration")}</th>
              <th>{t("cashpayment.tableAction", "Action")}</th>
            </tr>
          </thead>

          <tbody>
            {paymentList.map((r) => (
              <tr key={r.entryNo}>
                <td>{formatDate(r.entryDate)}</td>
                <td>{r.custId?.custName}</td>
                <td>{r.amount}</td>
                <td>{r.narr}</td>
                <td>
                  {/* <button
                    className="btn btn-sm btn-primary"
                    onClick={() => handleEditClick(r)}
                  >
                    {t("cashpayment.editButton", "Edit")}
                  </button> */}

                  <button
                    className="px-2 py-1 mx-1 btn btn-sm btn-danger"
                    onClick={() => handleDelete(r.entryNo)}
                  >
                    {t("cashpayment.deleteButton", "Delete")}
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

export default CashPaymentForm;
