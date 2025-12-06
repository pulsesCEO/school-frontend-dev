// src/components/account/Transactions/Forms/BankPaymentForm.js
import React, { useState, useEffect } from "react";
import { Plus, FileText, XCircle, Landmark } from "lucide-react";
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
  custId: "",
  tranType: "Bank Payment",
  amount: "",
  narr: "",
  bankId: "",
  schoolUdise: "",
  year: "",
  paymentType: "",
  img: null,
  billNo: "",
  headId: "",
  subheadId: "",
};

const BankPaymentForm = ({ isEditMode = false, transactionId = null }) => {
  const [formData, setFormData] = useState(initialFormData);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [parties, setParties] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [mainSubheadId, setMainSubheadId] = useState(0);
  const [editMode, setEditMode] = useState(false);
  const [editId, setEditId] = useState(null);
  const paymentTypes = [
    "Cheque",
    "NEFT",
    "RTGS",
    "IMPS",
    "UPI",
    "Direct Deposit",
    "Card Swipe",
  ];
  const [mainHeadBalance, setMainHeadBalance] = useState(0);
  const [currentBalance, setCurrentBalance] = useState(0);
  const [bankPaymentList, setBankPaymentList] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetchInitialData();
    loadBankPaymentData();
  }, [editMode, transactionId]);
  const { t } = useLanguage();

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const token = sessionStorage.getItem("token");
      if (!token) {
        setError(
          t("bankpay.authentication", "Authentication token not found.")
        );
        return;
      }

      const decodedToken = jwtDecode(token);
      const udiseNo = decodedToken?.udiseNo;

      if (!udiseNo) {
        setError(t("bankpay.uisdno", "UDISE number not found in token"));
        return;
      }

      // प्रारंभिक शाळा UDISE सेट करा
      setFormData((prev) => ({
        ...prev,
        schoolUdise: udiseNo,
      }));

      // बँक आणि ग्राहक आणा
      const [banksResponse, partiesResponse] = await Promise.all([
        apiService.getbyid("bank/byudiseno/", udiseNo),
        apiService.getbyid(
          "customermaster/getcustomerbyheadname/Sundry%20Creditors/",
          udiseNo
        ),
      ]);

      setBankAccounts(banksResponse.data || []);
      let selectedOpn = [];
      try {
        const opnBal = await apiService.getdata(`generalledger/${udiseNo}`);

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
              "bankpay.balncesheet",
              "Fill in the balance sheet entries in the general ledger!"
            ),
          });
          navigate("/clerk/dashboard");
          return;
        }

        console.log("Selected Opening Balances:", selectedOpn);
      } catch (error) {
        console.error(
          "Error fetching opening balances:",
          error.message || error
        );
      }

      const filtered = (partiesResponse.data || []).filter(
        (party) =>
          selectedOpn.includes(party.subheadId.subheadId) &&
          party.custName !== "Cash In Hand"
      );

      console.log(filtered);

      // const filter = filtered.filter(
      //   party =>
      // )

      setParties(filtered || []);

      console.log(partiesResponse.data);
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

      if (editMode && editId) {
        // विद्यमान व्यवहार डेटा आणा
        const existingData = await apiService.getbyid(
          "bankpayment/",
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
        `${t("bankpay.errorfetchdata", "Error fetching initial data")}:`,
        err
      );
      setError(
        `${t("bankpay.failedinitdata", "Failed to load initial data")}: ${
          err.message
        }`
      );
    } finally {
      setLoading(false);
    }
  };

  const loadBankPaymentData = async () => {
    const token = sessionStorage.getItem("token");
    if (!token) {
      setError(t("bankpay.authentication", "Authentication token not found."));
      return;
    }
    const decodedToken = jwtDecode(token);
    const udiseNo = decodedToken?.udiseNo;
    try {
      const res = await apiService.getdata(`bankpayment/getbyudise/${udiseNo}`);
      console.log(res.data, "paymentdata");

      setBankPaymentList(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError(null);
    setSuccess(null);
    if (name === "bankId") {
      const bank = bankAccounts.find((f) => f.id === Number(value));

      const init = async () => {
        const datas = await apiService.getdata("generalledger/");

        const opnNBalance = (datas.data || []).find(
          (b) =>
            b.entryType === "Opening Balance" &&
            (b.custId && Number(b.custId.custId)) ===
              Number(bank.custId && bank.custId.custId)
        );

        const transBalance = (datas.data || []).filter(
          (b) =>
            (b.entryType === "Bank Receipt" ||
              b.entryType === "Cash reciept" ||
              b.entryType === "Contra Payment" ||
              b.entryType === "Expense Payment") &&
            (b.custId && Number(b.custId.custId)) ==
              Number(bank.custId && bank.custId.custId)
        );
        console.log(bank.custId.custId);

        // console.log(+transBalance)

        const transBalance2 = (datas.data || []).filter(
          (b) =>
            (b.entryType === "Bank Payment" ||
              b.entryType === "Cash Payment" ||
              b.entryType === "Contra Payment" ||
              b.entryType === "Expense Payment") &&
            (b.custId && Number(b.custId.custId)) ===
              Number(bank.custId && bank.custId.custId)
        );

        // console.log( "transaction balance 2"+transBalance2);
        let trans = 0;
        transBalance2.map((a) => (trans += a.crAmt));
        console.log(trans);
        // console.log(opnNBalance.drAmt - trans);
        // setMainHeadBalance(opnNBalance.drAmt - trans)
        // console.log(mainHeadBalance);
        let transactionAmt = 0;
        transBalance.map((a) => (transactionAmt += a.drAmt));

        /*Bank balance logic*/
        const head = bank.headId && bank.headId.bookSideMaster.booksideName;

        const openingDr = opnNBalance?.drAmt || 0;
        const openingCr = opnNBalance?.crAmt || 0;

        if (head === "Liabilities") {
          const transBalance = (datas.data || []).filter(
            (b) =>
              b.entryType === "Bank Receipt" ||
              b.entryType === "Cash reciept" ||
              b.entryType === "Contra Payment" ||
              (b.entryType === "Expense Payment" &&
                (b.custId && Number(b.custId.custId)) ===
                  Number(bank.custId && bank.custId.custId))
          );

          const transBalance2 = (datas.data || []).filter(
            (b) =>
              b.entryType === "Bank Payment" ||
              b.entryType === "Cash Payment" ||
              b.entryType === "Expense Payment" ||
              (b.entryType === "Contra Payment" &&
                (b.custId && Number(b.custId.custId)) ===
                  Number(bank.custId && bank.custId.custId))
          );

          let trans = 0;
          transBalance2.map((a) => (trans += a.crAmt));
          console.log(trans);
          let transactionAmt = 0;
          transBalance.map((a) => (transactionAmt += a.drAmt));

          const amt = openingCr + trans - transactionAmt;
          return setMainHeadBalance(amt);
        }
        const amt = openingDr + transactionAmt - trans;
        return setMainHeadBalance(amt);
        // setMainHeadBalance(opnNBalance.drAmt + transactionAmt)
      };

      init();
      setMainSubheadId(bank.custId && bank.custId.custId);
    }
  };

  const handlePartyChange = (e) => {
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
      const init = async (selectedParty) => {
        console.log(selectedParty);

        const datas = await apiService.getdata("generalledger/");
        console.log(datas.data);
        const opnNBalance = (datas.data || []).find(
          (b) =>
            b.entryType === "Opening Balance" &&
            (b.custId && Number(b.custId.custId)) ===
              Number(selectedParty.custId)
        );
        // console.log(opnNBalance.drAmt)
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

        const openingCr = opnNBalance?.crAmt || 0;

        const amt = openingCr + trans - transactionAmt;
        setCurrentBalance(amt);
      };
      init(selectedParty);
    } else {
      setSelectedCustomer(null);
      setFormData((prev) => ({
        ...prev,
        custId: partyId,
        headId: "",
        subheadId: "",
      }));
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFormData((prev) => ({ ...prev, img: e.target.files[0] }));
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

  const validateForm = () => {
    const requiredFields = {
      bankId: t("bankpay.bankacc", "Bank account"),
      custId: t("bankpay.custparty", "Customer/Party"),
      amount: t("bankpay.amount", "the amount"),
      narr: t("bankpay.description", "Description"),
      paymentType: t("bankpay.paytype", "Payment type"),
    };

    for (const [field, label] of Object.entries(requiredFields)) {
      if (!formData[field] || formData[field] === "") {
        setError(`${label} ${t("bankpay.necessary", "is necessary")}`);
        return false;
      }
    }

    if (parseFloat(formData.amount) <= 0) {
      setError(t("bankpay.amountzero", "Amount must be greater than zero."));
      return false;
    }

    return true;
  };

  const handleEditClick = async (data) => {
    setFormData({
      createDate: data.createDate,
      entryDate: data.entryDate,
      custId: data.custId?.custId || "",
      tranType: "Bank Payment",
      amount: data.amount || "",
      narr: data.narr || "",
      bankId: data.bankId?.id || "",
      schoolUdise: data.schoolUdise?.udiseNo || "",
      year: data.year || "",
      paymentType: data.paymentType || "",
      img: null,
      billNo: data.billNo || "",
      headId: data.headId?.headId || "",
      subheadId: data.subheadId?.subheadId || "",
    });
    setEditMode(true);
    setEditId(data.entryNo);
    window.scrollTo({ top: 0, behavior: "smooth" });
    fetchInitialData();
    handleInputChange({
      target: {
        name: "bankId",
        value: data.bankId?.id, // pass the bank id from edit data
      },
    });
  };

  const handleDelete = async (id) => {
    Swal.fire({
      title: t("bankpay.deleteConfirmTitle", "Are you sure?"),
      text: t(
        "bankpay.deleteConfirmText",
        "This record will be permanently deleted!"
      ),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t("bankpay.deleteConfirmButton", "Yes, delete"),
      cancelButtonText: t("bankpay.deleteCancelButton", "Cancel"),
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await apiService.deleteById(`bankpayment/${id}`);

          Swal.fire(
            t("bankpay.deletedTitle", "Deleted!"),
            t("bankpay.deletedMessage", "Record has been deleted."),
            "success"
          );
          fetchInitialData();
          loadBankPaymentData(); // refresh table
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
      // मल्टिपार्ट फॉर्म सबमिशनसाठी FormData तयार करा
      const formDataToSend = new FormData();

      // img वगळून सर्व फॉर्म फील्ड जोडा
      Object.keys(formData).forEach((key) => {
        if (key !== "img" && formData[key] !== null && formData[key] !== "") {
          formDataToSend.append(key, formData[key]);
        }
      });

      // उपस्थित असल्यास इमेज फाइल जोडा
      if (formData.img) {
        formDataToSend.append("img", formData.img);
      }

      // रक्कम फील्ड बॅकएंड अपेक्षेशी जुळवा (कॅपिटल A)
      formDataToSend.set("Amount", formData.amount);
      formDataToSend.append("bankSubheadId", mainSubheadId);
      let response;
      if (editMode && editId) {
        if (formData.amount > mainHeadBalance) {
          Swal.fire({
            icon: "error",
            title: t("bankpay.failed", "Payment failed..."),
            text: t(
              "bankpay.notenoughbal",
              "There is not enough balance available for the selected party. Please check the amount!"
            ),
          });
          handleClear();
          return;
        }
        response = await apiService.put(
          `bankpayment/${editId}`,
          formDataToSend,
          {
            headers: { "Content-Type": "multipart/form-data" },
          }
        );
        fetchInitialData();
        Swal.fire(
          t(
            "bankpay.paysucess",
            "Successful, bank payment successfully processed!"
          ),
          "success"
        );
      } else {
        console.log(
          " formdata amount" +
            formData.amount +
            "currentBalance" +
            currentBalance
        );

        if (formData.amount > mainHeadBalance) {
          Swal.fire({
            icon: "error",
            title: t("bankpay.failed", "Payment failed..."),
            text: t(
              "bankpay.notenoughbal",
              "There is not enough balance available for the selected party. Please check the amount!"
            ),
          });
          handleClear();
          return;
        }
        response = await apiService.post("bankpayment/", formDataToSend, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        fetchInitialData();
        Swal.fire(
          t(
            "bankpay.savesucess",
            "Successful, bank payment successfully saved!"
          ),
          "success"
        );
      }

      setSuccess(
        `${t("bankpay.bankpay", "Bank payment")} ${
          editMode ? t("bankpay.update", "Update") : t("bankpay.save", "Save")
        } ${t("bankpay.donesucess", "Done successfully")}!`
      );

      fetchInitialData();
      loadBankPaymentData();

      if (!editMode) {
        // नवीन एंट्रीसाठी फॉर्म रीसेट करा
        setFormData((prev) => ({
          ...initialFormData,
          createDate: new Date().toISOString().split("T")[0],
          entryDate: new Date().toISOString().split("T")[0],
          schoolUdise: prev.schoolUdise,
        }));
        setSelectedCustomer(null);
      }
    } catch (err) {
      console.error(t("bankpay.submiterror", "Submit error"), err);
      setError(
        `${t("bankpay.operationfail", "Operation failed")}: ${
          err.response?.data?.message || err.message
        }`
      );
    } finally {
      setLoading(false);
      setMainHeadBalance(0);
      setCurrentBalance(0);
    }
  };

  const handleClear = () => {
    const currentUdise = formData.schoolUdise;
    // const nextVoucher = `BP-${new Date().getFullYear().toString().slice(-2)}${(new Date().getMonth() + 1).toString().padStart(2, '0')}-00${Math.floor(Math.random() * 100) + 1}`;

    setFormData({
      ...initialFormData,
      // voucherNo: isEditMode ? formData.voucherNo : nextVoucher,
      createDate: new Date().toISOString().split("T")[0],
      entryDate: new Date().toISOString().split("T")[0],
      schoolUdise: currentUdise,
    });
    setSelectedCustomer(null);
    setError(null);
    setSuccess(null);
    setEditId(null);
    setEditMode(false);
    setMainHeadBalance(null);
    setCurrentBalance(null);
  };

  if (loading && !formData.voucherNo && !editMode) {
    return (
      <div className="text-center p-5">
        <div className="spinner-border"></div>
        <p>{t("bankpay.load", "Loading form...")}</p>
      </div>
    );
  }

  return (
    <div className="container-fluid py-3">
      <div className="row mb-3">
        <div className="col-12">
          <h3>
            {editMode
              ? t("bankpay.editbankrecp", "Edit bank receipt")
              : t("bankpay.newbankrecp", "New bank receipt")}
          </h3>
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb">
              <li className="breadcrumb-item">
                <Link to="/clerk/dashboard">
                  {t("bankpay.transction", "transactions")}
                </Link>
              </li>
              <li className="breadcrumb-item active" aria-current="page">
                {editMode
                  ? t("bankpay.edited", "Edited")
                  : t("bankpay.new", "New")}{" "}
                {t("bankpay.bankpay", "Bank payment")}
              </li>
            </ol>
          </nav>
        </div>
      </div>

      {/* {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {success && <div className="alert alert-success" role="alert">{success}</div>} */}

      <div className="card">
        <div className="card-header">
          <h5 className="mb-0">
            <Landmark size={20} className="me-2" />
            {t("bankpay.entrbankedit", "Enter bank payment details.")}
          </h5>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="mb-4 bg-light p-3 rounded">
              <h5 className="border-bottom pb-2 mb-3 fw-bold">
                <BiIdCard className="me-2" />
                {t("bankpay.payeeacc", "Payee Account Information")}
              </h5>
              <div className="row g-3 mb-3">
                <div className="col-md-3">
                  <label htmlFor="entryDate" className="form-label">
                    {t("bankpay.entrydate", "Entry date *")}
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
                <div className="col-md-6">
                  <label htmlFor="bankId" className="form-label">
                    {t("bankpay.bankacc1", "Bank account *")}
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
                      {t("bankpay.bankaccselect", "Select Bank Account")}
                    </option>
                    {bankAccounts.map((bank) => (
                      <option key={bank.id} value={bank.id}>
                        {bank.bankname} - {bank.accountno}
                      </option>
                    ))}
                  </select>
                </div>
                {editMode ? (
                  <div></div>
                ) : (
                  <div className="col-md-4">
                    <label className="form-label">
                      {t("bankpay.currbal", "Current balance")}
                    </label>
                    <input
                      type="Number"
                      className="form-control"
                      value={mainHeadBalance}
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
                {t("bankpay.recpaccinfo", "Recipient Account Information")}
              </h5>
              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label htmlFor="custId" className="form-label">
                    {t("bankpay.payparty", "Payment to (party) *")}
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
                      {t("bankpay.payeeparty", "Choose a party/payee")}
                    </option>
                    {parties.map((party) => (
                      <option key={party.custId} value={party.custId}>
                        {party.custName}
                      </option>
                    ))}
                  </select>
                </div>
                {editMode ? (
                  <div></div>
                ) : (
                  <div className="col-md-4">
                    <label className="form-label">
                      {t("bankpay.currbal", "Current balance")}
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
                {t("bankpay.amountdue", "Amount due and other information")}
              </h5>

              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label htmlFor="paymentType" className="form-label">
                    {t("bankpay.paytype", "Payment Type *")}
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
                      {t("bankpay.selectpaytype", "Select payment type")}
                    </option>
                    {paymentTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-6">
                  <label htmlFor="img" className="form-label">
                    {t("bankpay.checkcopy", "Check/slip/receipt copy")}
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
                      {t("bankpay.selected", "Selected:")} {formData.img.name}
                    </small>
                  )}
                </div>
                <div className="col-md-6">
                  <label htmlFor="amount" className="form-label">
                    {t("bankpay.amount1", "Amount *")}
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

                <div className="col-md-6">
                  <label htmlFor="narr" className="form-label">
                    {t("bankpay.desc/purp", "Description/Purpose *")}
                  </label>
                  <input
                    type="text"
                    id="narr"
                    name="narr"
                    className="form-control"
                    value={formData.narr}
                    onChange={handleInputChange}
                    placeholder={t(
                      "bankpay.example",
                      "E.g., vendor payment for supplies"
                    )}
                    required
                  />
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
                    ? t("bankpay.updating", "Updating...")
                    : t("bankpay.saving", "Saving...")
                  : editMode
                  ? t("bankpay.updatepay", "Update the payment")
                  : t("bankpay.savepay", "Save the payment")}
              </button>
              <button
                type="button"
                className="btn btn-info"
                disabled={loading || !formData.amount}
              >
                <FileText size={16} className="me-1" />{" "}
                {t("bankpay.print", "Print voucher")}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleClear}
                disabled={loading}
              >
                <XCircle size={16} className="me-1" />
                {t("bankpay.clear", "Clear")}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* ------------------------------- */}
      <div className="card mt-5">
        <div className="card-header">
          <h3 className="mt-4 text-center fw-bold text-primary">
            {t("bankpay.tablecashReceiptsHeading", "Bank Payments")}
          </h3>
        </div>

        <table className="table table-bordered mt-2">
          <thead>
            <tr>
              <th>{t("bankpay.tableDate", "Date")}</th>
              <th>{t("bankpay.tableCustomer", "Customer")}</th>
              <th>{t("bankpay.tableAmount", "Amount")}</th>
              <th>{t("bankpay.tableNarration", "Narration")}</th>
              <th>{t("bankpay.tableAction", "Action")}</th>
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
                    {t("bankpay.editButton", "Edit")}
                  </button> */}

                  <button
                    className="px-2 py-1 mx-1 btn btn-sm btn-danger"
                    onClick={() => handleDelete(r.entryNo)}
                  >
                    {t("bankpay.deleteButton", "Delete")}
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

export default BankPaymentForm;
