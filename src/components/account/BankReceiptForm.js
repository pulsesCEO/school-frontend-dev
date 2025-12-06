// src/components/account/Transactions/Forms/BankReceiptForm.js
import React, { useState, useEffect } from "react";
import { Plus, FileText, XCircle, Landmark } from "lucide-react";
import { data, Link, useNavigate } from "react-router-dom";
import apiService from "../../services/api.service";
import { jwtDecode } from "jwt-decode";
import Swal from "sweetalert2";
import { BiIdCard } from "react-icons/bi";
import { useLanguage } from "../../services/LanguageContext";

const initialFormData = {
  createDate: new Date().toISOString().split("T")[0],
  entryDate: new Date().toISOString().split("T")[0],
  custId: "",
  tranType: "Bank Receipt",
  amount: "",
  narr: "",
  bankId: "",
  schoolUdise: null,
  year: "",
  paymentType: "",
  img: null,
  billNo: "",
  headId: "",
  subheadId: "",
};

const BankReceiptForm = ({ isEditMode = false, transactionId = null }) => {
  const [formData, setFormData] = useState(initialFormData);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [parties, setParties] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [customerCurrentBalence, setCustomerCurrentBalence] = useState(null);
  const [bankCurrentBalance, setBankCurrentBalance] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [generalledgerData, setGeneralledgerData] = useState(null);
  const [bankPaymentList, setBankPaymentList] = useState([]);
  const [editMode, setEditMode] = useState(false);
  const [editId, setEditId] = useState(null);

  const udiseNo = jwtDecode(sessionStorage.getItem("token"))?.udiseNo;

  const navigate = useNavigate();
  const { t } = useLanguage();

  // Payment types in Marathi
  const paymentTypes = [
    "Cheque",
    "NEFT",
    "RTGS",
    "IMPS",
    "UPI",
    "Direct Deposit",
    "Card Swipe",
  ];

  useEffect(() => {
    fetchInitialData();
    fetchBankPaymentData();
  }, [editMode, transactionId]);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      if (!udiseNo) {
        return;
      }

      setFormData((prev) => ({
        ...prev,
        schoolUdise: udiseNo,
      }));

      const banks = await apiService.getbyid("bank/byudiseno/", udiseNo);

      const headname = "Sundry Debtors";
      const partiesData = await apiService.getdata(
        `customermaster/getcustomerbyheadname/${headname}/${udiseNo}`
      );
      // setCustomers(customersData.data || []);
      console.log(partiesData.data);

      const leadgerDatas = await apiService.getbyid("generalledger/", udiseNo);

      console.log(leadgerDatas.data);

      let selectedOpn = [];
      for (let i = 0; i < leadgerDatas.data.length; i++) {
        selectedOpn.push(
          leadgerDatas.data[i].subhead && leadgerDatas.data[i].subhead.subheadId
        );
      }

      // console.log(selectedOpn);

      const filtered = (partiesData.data || []).filter((party) =>
        selectedOpn.includes(party.subheadId.subheadId)
      );

      const filteredBank = (banks.data || []).filter((bank) =>
        selectedOpn.includes(bank.custId.custId)
      );

      setBankAccounts(filteredBank || []);
      setParties(filtered || []);
      setGeneralledgerData(leadgerDatas.data || []);

      // if (bankAccounts.length === 0 || parties.length === 0) {

      // }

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

      if (calculatefinancialYear()) {
        setFormData((prev) => ({ ...prev, year: calculatefinancialYear() }));
      }

      if (!bankAccounts || !parties) {
        Swal.fire({
          icon: "error",
          title: "Oops...",
          text: t(
            "bankrecpt.genleader",
            "Fill in the balance sheet entries in the general ledger!"
          ),
        });

        navigate("/clerk/dashboard");
      }

      if (isEditMode && transactionId) {
        console.log("Edit BR ID:", transactionId);
      } else {
        setFormData((prev) => ({ ...prev }));
      }
    } catch (err) {
      setError(
        `${t("bankrecpt.intdatafail", "Failed to load initial data.")}: ${
          err.message
        }`
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchBankPaymentData = async () => {
    try {
      const res = await apiService.getdata(`bankreceipt/getbyudise/${udiseNo}`);
      console.log(res.data, "bank receipt");

      setBankPaymentList(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });

    if (name === "bankId") {
      const bankAccount = bankAccounts.find(
        (b) => Number(b.id) === Number(value)
      );
      const bankHead = bankAccount.headId?.bookSideMaster?.booksideName;
      const openBalence = generalledgerData.find(
        (b) =>
          b.entryType === "Opening Balance" &&
          b.custId &&
          Number(b.custId.custId) === bankAccount.custId.custId
      );

      const transactionBalance = generalledgerData.filter(
        (b) =>
          (b.entryType === "Bank Receipt" ||
            b.entryType === "Bank Payment" ||
            b.entryType === "Contra Payment" ||
            b.entryType === "Expense Payment") &&
          b.custId &&
          Number(b.custId.custId) === bankAccount.custId.custId
      );
      let drTransAmt = 0;
      let crTransAmt = 0;
      transactionBalance.forEach((a) => {
        drTransAmt += a.drAmt || 0;
        crTransAmt += a.crAmt || 0;
      });

      let openAmount = 0;
      let balance = 0;

      if (bankHead === "Liabilities") {
        openAmount = openBalence?.crAmt || 0;
        balance = openAmount + crTransAmt - drTransAmt;
      } else {
        openAmount = openBalence?.drAmt || 0;
        balance = openAmount + drTransAmt - crTransAmt;
      }

      setBankCurrentBalance(balance);
    }

    setError(null);
    setSuccess(null);
  };

  const handlePartyChange = async (e) => {
    const partyId = e.target.value;
    const selectedParty = parties.find((p) => p.custId === parseInt(partyId));

    if (selectedParty) {
      setSelectedCustomer(selectedParty);
      setFormData((prev) => ({
        ...prev,
        custId: partyId,
        headId: selectedParty.headId?.headId || "",
        subheadId: selectedParty.subheadId?.subheadId || "",
      }));
    } else {
      setSelectedCustomer(null);
      setFormData((prev) => ({
        ...prev,
        custId: partyId,
        headId: "",
        subheadId: "",
      }));
    }

    // const datas = await apiService.getbyid("generalledger/", udiseNo);
    // console.log(datas.data);

    const openBalence = (generalledgerData || []).find(
      (b) =>
        b.entryType === "Opening Balance" &&
        b.custId &&
        Number(b.custId.custId) === Number(selectedParty.custId)
    );

    const openingAmt = openBalence?.drAmt || 0;

    console.log(selectedParty.custId);
    console.log(generalledgerData[2]);

    const transBalence = (generalledgerData || []).filter(
      (b) =>
        (b.entryType === "Bank Receipt" ||
          b.entryType === "Cash Receipt" ||
          b.entryType === "Journal Payment") &&
        Number(b.subhead.subheadId) ===
          Number(selectedParty.subheadId.subheadId)
    );

    console.log(transBalence);

    let crtransactionAmt = 0;
    transBalence.forEach((a) => (crtransactionAmt += a.crAmt));

    let drtransactionAmt = 0;
    transBalence.forEach((a) => (drtransactionAmt += a.drAmt));

    const balance = openingAmt - crtransactionAmt + drtransactionAmt;

    setCustomerCurrentBalence(balance);
  };

  const validateForm = () => {
    const requiredFields = {
      bankId: t("bankrecpt.bankaccount", "bank account"),
      custId: t("bankrecpt.cust/party", "Customer/Party"),
      amount: t("bankrecpt.amount", "the amount"),
      narr: t("bankrecpt.descrip", "Description"),
      paymentType: t("bankrecpt.paytype", "Payment type"),
    };

    for (const [field, label] of Object.entries(requiredFields)) {
      if (!formData[field] || formData[field] === "") {
        setError(`${label} ${t("bankrecpt.necessary", "is necessary")}`);
        return false;
      }
    }

    if (parseFloat(formData.amount) <= 0) {
      setError(t("bankrecpt.amountzero", "Amount must be greater than zero."));
      return false;
    }

    return true;
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFormData((prev) => ({ ...prev, img: e.target.files[0] }));
    }
  };

  const handleEditClick = async (data) => {
    setFormData({
      createDate: data.createDate || "",
      entryDate: data.entryDate || "",
      custId: data.custId?.custId || "",
      tranType: "Bank Receipt",
      amount: data.amount || "",
      narr: data.narr || "",
      bankId: data.bankId?.id || "",
      schoolUdise: data.schoolUdise?.udiseNo,
      year: data.year || "",
      paymentType: data.paymentType || "",
      img: null,
      billNo: data.billNo || 0,
      headId: data.headId?.headId || "",
      subheadId: data.subheadId?.subheadId || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
    setEditMode(true);
    setEditId(data.entryNo);
    fetchInitialData();
  };

  const handleDelete = async (id) => {
    Swal.fire({
      title: t("bankrecpt.deleteConfirmTitle", "Are you sure?"),
      text: t(
        "bankrecpt.deleteConfirmText",
        "This record will be permanently deleted!"
      ),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t("bankrecpt.deleteConfirmButton", "Yes, delete"),
      cancelButtonText: t("bankrecpt.deleteCancelButton", "Cancel"),
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await apiService.deleteById(`bankreceipt/${id}`);

          Swal.fire(
            t("bankrecpt.deletedTitle", "Deleted!"),
            t("bankrecpt.deletedMessage", "Record has been deleted."),
            "success"
          );
          fetchInitialData();
          fetchBankPaymentData(); // refresh table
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

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      const formDataToSend = new FormData();

      Object.keys(formData).forEach((key) => {
        if (key !== "img" && formData[key] !== null && formData[key] !== "") {
          formDataToSend.append(key, formData[key]);
        }
      });

      if (formData.img) {
        formDataToSend.append("img", formData.img);
      }

      formDataToSend.set("Amount", formData.amount);

      let response;
      if (editMode && editId) {
        response = await apiService.put(
          `bankreceipt/${editId}`,
          formDataToSend,
          {
            headers: { "Content-Type": "multipart/form-data" },
          }
        );
        Swal.fire(
          t(
            "bankrecpt.sucessedit",
            "Successful, Bank receipt successfully edited!"
          ),
          "success"
        );
      } else {
        if (formData.amount > customerCurrentBalence) {
          const result = await Swal.fire({
            title: t(
              "bankrecpt.grtavaiblebal",
              "The amount is greater than the available balance. Do you still want to accept?"
            ),
            showDenyButton: true,
            showCancelButton: true,
            confirmButtonText: t("bankrecpt.saveit", "Yes, save it"),
            denyButtonText: t("bankrecpt.dontsave", "No, don't save changes."),
          });

          if (result.isConfirmed) {
            response = await apiService.post("bankreceipt/", formDataToSend, {
              headers: { "Content-Type": "multipart/form-data" },
            });
            Swal.fire(t("bankrecpt.saved", "Saved!"), "", "success");
            handleClear();
            fetchInitialData();
          } else {
            Swal.fire(
              t("bankrecpt.changenotsave", "Changes were not saved."),
              "",
              "info"
            );
            handleClear();
          }

          return;
        }

        response = await apiService.post("bankreceipt/", formDataToSend, {
          headers: { "Content-Type": "multipart/form-data" },
        });

        handleClear();
        fetchInitialData();
        fetchBankPaymentData();
        Swal.fire(
          t(
            "bankrecpt.recpsaved",
            "Successful, Bank receipt saved successfully!"
          ),
          "success"
        );
      }

      // setSuccess(`बँक पावती ${isEditMode ? 'अपडेट' : 'जतन'} यशस्वीरीत्या झाली!`);

      handleClear();
      fetchInitialData();
      if (!editMode) {
        setFormData((prev) => ({
          ...initialFormData,
          createDate: new Date().toISOString().split("T")[0],
          entryDate: new Date().toISOString().split("T")[0],
          schoolUdise: prev.schoolUdise,
        }));
        setSelectedCustomer(null);
      }
    } catch (err) {
      console.error(`${t("bankrecpt.submiterror", "Submit error")}:`, err);
      setError(
        `${t("bankrecpt.operationfail", "Operation failed")}: ${
          err.response?.data?.message || err.message
        }`
      );
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  };

  const handleClear = () => {
    const currentUdise = formData.schoolUdise;
    setFormData({
      ...initialFormData,
      createDate: new Date().toISOString().split("T")[0],
      entryDate: new Date().toISOString().split("T")[0],
      schoolUdise: currentUdise,
      img: null,
    });
    setBankCurrentBalance(null);
    setCustomerCurrentBalence(null);
    setSelectedCustomer(null);
    setEditMode(false);
    setEditId(null);
    setError(null);
    setSuccess(null);
  };

  if (loading && !formData.voucherNo && !isEditMode) {
    return (
      <div className="text-center p-5">
        <div className="spinner-border"></div>
        <p>{t("bankrecpt.formload", "Form is loading...")}</p>
      </div>
    );
  }

  return (
    <div className="container-fluid py-3">
      <div className="row mb-3">
        <div className="col-12">
          <h3>
            {editMode
              ? t("bankrecpt.editbankrecp", "Edit bank receipt")
              : t("bankrecpt.newbankrecp", "New bank receipt")}
          </h3>
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb">
              <li className="breadcrumb-item">
                <Link to="/clerk/dashboard">
                  {t("bankrecpt.transction", "transactions")}
                </Link>
              </li>
              <li className="breadcrumb-item active" aria-current="page">
                {editMode
                  ? t("bankrecpt.edited", "Edited")
                  : t("bankrecpt.new", "New")}{" "}
                {t("bankrecpt.bankrecp", "Bank Receipt")}
              </li>
            </ol>
          </nav>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}
      {success && (
        <div className="alert alert-success" role="alert">
          {success}
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h5 className="mb-0">
            <Landmark size={20} className="me-2" />
            {t("bankrecpt.entrbankedit", "Enter bank receipt details")}
          </h5>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="mb-4 bg-light p-3 rounded">
              <div className="row g-3 mb-3">
                <div className="col-md-3">
                  <label htmlFor="createDate" className="form-label">
                    {t("bankrecpt.date", "Date *")}
                  </label>
                  <input
                    type="date"
                    id="createDate"
                    name="createDate"
                    className="form-control"
                    value={formData.createDate}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="mb-4 bg-light p-3 rounded">
              <h5 className="border-bottom pb-2 mb-3 fw-bold">
                <BiIdCard className="me-2" />
                {t("bankrecpt.payeeacc", "Payee Account Information")}
              </h5>
              <div className="row g-3 mb-3">
                <div className="col-md-5">
                  <label htmlFor="custId" className="form-label">
                    {t("bankrecpt.recvparty", "Received from (party) *")}
                  </label>
                  <select
                    id="custId"
                    name="custId"
                    className="form-select"
                    value={formData.custId}
                    onChange={handlePartyChange}
                    required
                  >
                    <option value="">
                      {t("bankrecpt.party/depo", "Select Party/Depositor")}
                    </option>
                    {parties.map((p) => (
                      <option key={p.custId} value={p.custId}>
                        {p.custName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-3">
                  <label className="form-label">
                    {t("bankrecpt.accno", "Account no.")}
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.custId || ""}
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
                      {t("bankrecpt.currbal", "Current balance")}
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      value={customerCurrentBalence || ""}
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
                {t("bankrecpt.recpaccinfo", "Recipient Account Information")}
              </h5>
              <div className="row g-3 mb-3">
                <div className="col-md-5">
                  <label htmlFor="bankId" className="form-label">
                    {t("bankrecpt.bankaccdeb", "Bank account (debit) *")}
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
                      {t("bankrecpt.selctbankacc", "Select Bank Account")}
                    </option>
                    {bankAccounts.map((bank) => (
                      <option key={bank.id} value={bank.id}>
                        {bank.bankname} ({bank.accountno})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-3">
                  <label className="form-label">
                    {t("bankrecpt.accno", "Account no.")}
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.bankId || ""}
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
                      {t("bankrecpt.currbal", "Current balance")}
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      value={bankCurrentBalance || ""}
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
                {t("bankrecpt.amountdue", "Amount due and other information")}
              </h5>

              <div className="row g-3 mb-3">
                <div className="col-md-4">
                  <label htmlFor="amount" className="form-label">
                    {t("bankrecpt.amount", "Amount *")}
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
                    {t("bankrecpt.desc/purp", "Description/Purpose *")}
                  </label>
                  <input
                    type="text"
                    id="narr"
                    name="narr"
                    className="form-control"
                    value={formData.narr}
                    onChange={handleInputChange}
                    placeholder={t(
                      "bankrecpt.example",
                      "E.g., online fee transfer, receiving grants"
                    )}
                    required
                  />
                </div>
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-5">
                  <label htmlFor="paymentType" className="form-label">
                    {t("bankrecpt.paytype", "Payment Type *")}
                  </label>
                  <select
                    id="paymentType"
                    name="paymentType"
                    className="form-select"
                    value={formData.paymentType}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="">
                      {t("bankrecpt.selectpaytype", "Select payment type")}
                    </option>
                    {paymentTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-7">
                  <label htmlFor="img" className="form-label">
                    {t("bankrecpt.checkcopy", "Check/slip/receipt copy")}
                  </label>
                  <input
                    type="file"
                    id="img"
                    name="img"
                    className="form-control"
                    onChange={handleFileChange}
                    accept="image/*"
                  />
                  {formData.img && (
                    <small className="text-muted">
                      {t("bankrecpt.selected", "Selected:")} {formData.img.name}
                    </small>
                  )}
                </div>
              </div>
            </div>

            <div className="row g-3 mb-3"></div>

            <div className="d-flex gap-2 mt-4">
              <button
                type="submit"
                className="btn btn-success"
                disabled={loading}
              >
                <Plus size={16} className="me-1" />
                {loading
                  ? editMode
                    ? t("bankrecpt.updating", "Updating...")
                    : t("bankrecpt.saving", "Saving...")
                  : editMode
                  ? t("bankrecpt.updaterecpt", "Update the receipt")
                  : t("bankrecpt.saverecpt", "Save the receipt")}
              </button>
              {/* <button
                type="button"
                className="btn btn-info"
                disabled={loading || !formData.amount}
              >
                <FileText size={16} className="me-1" />
                {t("bankrecpt.printrecpt", "Print the receipt")}
              </button> */}
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleClear}
                disabled={loading}
              >
                <XCircle size={16} className="me-1" />
                {t("bankrecpt.clear", "Clear")}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* ---------------------- */}

      <div className="card mt-5">
        <div className="card-header">
          <h3 className="mt-4 text-center fw-bold text-primary">
            {t("bankrecpt.tablecashReceiptsHeading", "Bank Receipts")}
          </h3>
        </div>

        <table className="table table-bordered mt-2">
          <thead>
            <tr>
              <th>{t("bankrecpt.tableDate", "Date")}</th>
              <th>{t("bankrecpt.tableCustomer", "Customer")}</th>
              <th>{t("bankrecpt.tableAmount", "Amount")}</th>
              <th>{t("bankrecpt.tableNarration", "Narration")}</th>
              <th>{t("bankrecpt.tableAction", "Action")}</th>
            </tr>
          </thead>

          <tbody>
            {bankPaymentList.map((r) => (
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
                    {t("bankrecpt.editButton", "Edit")}
                  </button> */}

                  <button
                    className="px-2 py-1 mx-1 btn btn-sm btn-danger"
                    onClick={() => handleDelete(r.entryNo)}
                  >
                    {t("bankrecpt.deleteButton", "Delete")}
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

export default BankReceiptForm;
