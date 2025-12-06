// src/components/account/Transactions/Forms/CashReceiptForm.js
import React, { useState, useEffect } from "react";
import { Plus, FileText, XCircle } from "lucide-react";
import { data, Link, useNavigate } from "react-router-dom";
import apiService from "../../services/api.service";
import { jwtDecode } from "jwt-decode";
import { BiIdCard } from "react-icons/bi";
import Swal from "sweetalert2";
import { useLanguage } from "../../services/LanguageContext";

const initialFormData = {
  createDate: new Date().toISOString().split("T")[0],
  custId: "",
  headId: null,
  subheadId: null,
  amount: "",
  narr: "",
  debitAccountId: "CASH_IN_HAND",
  tranType: "Cash Receipt",
  year: "",
};

const CashReceiptForm = ({ isEditMode = false, transactionId = null }) => {
  const [mainHead, setMainHead] = useState({});
  const [formData, setFormData] = useState(initialFormData);
  const [creditAccounts, setCreditAccounts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [selectCustomer, setSelectCustomer] = useState({});
  const [mainHeadBalance, setMainHeadBalance] = useState(0);
  const [currentBalance, setCurrentBalance] = useState(null);
  const [receiptList, setReceiptList] = useState([]);
  const [editMode, setEditMode] = useState(false);
  const [editId, setEditId] = useState(null);
  const navigate = useNavigate();

  const { t } = useLanguage();

  const schoolUdise = jwtDecode(sessionStorage.getItem("token"))?.udiseNo;

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      if (!schoolUdise) {
        setCustomers([]);
        return;
      }

      const headname = "Sundry Debtors";
      const customersData = await apiService.getdata(
        `customermaster/getcustomerbyheadname/${headname}/${schoolUdise}`
      );
      const leadgerData = await apiService.getdata(
        `generalledger/${schoolUdise}`
      );

      let selectedOpn = [];

      for (let i = 0; i < leadgerData.data.length; i++) {
        selectedOpn.push(
          leadgerData.data[i].subhead && leadgerData.data[i].subhead.subheadId
        );
      }

      const filtered = (customersData.data || []).filter((party) =>
        selectedOpn.includes(party.custId)
      );
      const customersData1 = await apiService.getdata(
        `customermaster/getcustomerbyheadname/Cash%20In%20Hand/${schoolUdise}`
      );
      const recordMain = (customersData1.data || []).find(
        (c) =>
          c.custName === "Cash In Hand" &&
          selectedOpn.includes(c.subheadId.subheadId)
      );

      if (!recordMain) {
        Swal.fire({
          icon: "error",
          title: "Oops...",
          text: t(
            "cashreceiptform.errorTextLedger",
            "Please fill in the entry from the trial balance in the General Ledger!"
          ),
        });
        navigate("/clerk/dashboard");
        return;
      }

      setCustomers(filtered || []);
      setMainHead({
        headName: recordMain.custName,
        headId: recordMain.headId.headId,
        subheadId: recordMain.subheadId.subheadId,
      });

      const init = async () => {
        const datas = await apiService.getdata("generalledger/");
        const openBalance = (datas.data || []).find(
          (b) =>
            b.entryType === "Opening Balance" &&
            (b.custId && Number(b.custId.custId)) === Number(recordMain.custId)
        );
        // console.log(opnNBalance.drAmt)
        const transBalance = (datas.data || []).filter(
          (b) =>
            b.entryType === "Cash Receipt" ||
            (b.entryType === "Expense Payment" &&
              (b.custId && Number(b.custId.custId)) ===
                Number(recordMain.custId))
        );
        const transBalance2 = (datas.data || []).filter(
          (b) =>
            b.entryType === "Cash Payment" ||
            (b.entryType === "Expense Payment" &&
              (b.custId && Number(b.custId.custId)) ===
                Number(recordMain.custId))
        );
        let trans = 0;
        transBalance2.map((a) => (trans += a.crAmt));

        console.log(recordMain.custId);

        console.log(datas.data);

        const transAmt = (datas.data || []).filter(
          (b) =>
            (b.entryType === "Cash Payment" ||
              b.entryType === "Cash Receipt" ||
              b.entryType === "Contra Payment" ||
              b.entryType === "Expense Payment") &&
            (b.custId && Number(b.custId.custId)) === Number(recordMain.custId)
        );

        let drTransaction = 0;
        let crTransaction = 0;

        console.log(transAmt);

        transAmt.forEach((a) => {
          drTransaction += a.drAmt || 0;
          crTransaction += a.crAmt || 0;
        });

        const openingDr = openBalance?.drAmt || 0;

        setMainHeadBalance(openingDr + drTransaction - crTransaction);

        setYear();
      };

      init();

      if (isEditMode && transactionId) {
        console.log("Edit mode for transaction ID:", transactionId);
      } else {
        setFormData((prev) => ({ ...prev }));
      }
    } catch (err) {
      setError(
        `${t(
          "cashreceiptform.openingDataLoadFailed",
          "Failed to load initial data:"
        )} ${err.message}`
      );
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadReceipts = async () => {
    try {
      const res = await apiService.getdata(
        `cashreceipt/getbyudise/${schoolUdise}`
      );
      setReceiptList(res.data);
    } catch (err) {
      console.error(err);
    }
  };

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

  useEffect(() => {
    fetchInitialData();
    loadReceipts();
  }, [transactionId]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    setError(null);
    setSuccess(null);
  };

  const handleCustomerChange = async (e) => {
    const customerId = e.target.value;

    const fetchAndSetCustomer = async () => {
      try {
        const customerData = await apiService.getbyid(
          "customermaster/",
          customerId
        );
        const selectedCustomer = customerData.data;
        console.log(customerData.data);
        console.log(selectedCustomer);

        if (
          !selectedCustomer ||
          !selectedCustomer.subheadId ||
          !selectedCustomer.subheadId.subheadId
        ) {
          console.error("Invalid customer data or missing subheadId");
          setError(
            t(
              "cashreceiptform.errorIncompleteAccountInfo",
              "The selected account information is incomplete."
            )
          );
          return;
        }

        setSelectCustomer(selectedCustomer);
        console.log(selectCustomer);

        setFormData((prev) => ({
          ...prev,
          custId: customerId,
          headId: selectedCustomer.headId.headId || "",
          subheadId: selectedCustomer.subheadId.subheadId || "",
        }));

        // Now fetch ledger balance
        const datas = await apiService.getdata(`generalledger/${schoolUdise}`);

        const opnNBalance = (datas.data || []).find(
          (b) =>
            b.entryType === "Opening Balance" &&
            b.custId &&
            Number(b.custId && b.custId.custId) ===
              Number(selectedCustomer.custId)
        );

        console.log(opnNBalance);

        const transBalance = (datas.data || []).filter(
          (b) =>
            (b.entryType === "Cash Receipt" ||
              b.entryType === "Bank Receipt" ||
              b.entryType === "Journal Payment") &&
            b.subhead &&
            Number(b.subhead.subheadId) ===
              Number(selectedCustomer.subheadId.subheadId)
        );

        const openingAmt = opnNBalance?.drAmt || 0;

        let transactionAmt = 0;
        transBalance.forEach((a) => (transactionAmt += a.crAmt || 0));

        let drtransaction = 0;
        transBalance.forEach((a) => (drtransaction += a.drAmt || 0));

        const balance = openingAmt - transactionAmt + drtransaction;
        setCurrentBalance(balance);
      } catch (err) {
        console.error("Error fetching customer or ledger data", err);
        setError(
          t(
            "cashreceiptform.errorFetchingPartyOrBalance",
            "An error occurred while fetching party information or balance."
          )
        );
      }
    };

    fetchAndSetCustomer();
  };

  const handleEditClick = async (data) => {
    console.log(data);

    try {
      setFormData({
        createDate: data.entryDate?.split("T")[0] || "",
        custId: data.custId?.custId || "",
        headId: data.headId?.headId || "",
        subheadId: data.subheadId?.subheadId || "",
        amount: data.amount || "",
        narr: data.narr || "",
        debitAccountId: data.debitAccountId || "CASH_IN_HAND",
        tranType: "Cash Receipt",
        year: data.year || "",
        voucherNo: data.voucherNo || "",
      });

      setEditMode(true);
      // console.log(data);
      await handleCustomerChange({
        target: { value: data.custId?.custId },
      });
      window.scrollTo({ top: 0, behavior: "smooth" });

      setEditId(data.entryNo);
    } catch (err) {
      console.error("Failed to load receipt for edit", err);
      Swal.fire("Error", "Could not load data", "error");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      setError(
        t(
          "cashreceiptform.errorAmountMustBeGreater",
          "Amount must be greater than zero."
        )
      );
      return;
    }
    if (!formData.receivedFromName && !formData.custId) {
      setError(
        t(
          "cashreceiptform.errorSpecifyReceivedFrom",
          "Please specify from whom the amount was received."
        )
      );
      return;
    }
    if (!formData.narr.trim()) {
      setError(
        t(
          "cashreceiptform.errorPurposeRequired",
          "Description/Purpose is required."
        )
      );
      return;
    }

    const payload = {
      ...formData,
      amount: parseFloat(formData.amount),
      schoolUdise: schoolUdise,
      entryDate: formData.createDate,
    };

    setLoading(true);

    try {
      // Check if balance is less than amount
      if (payload.amount > currentBalance) {
        const result = await Swal.fire({
          title: t(
            "cashreceiptform.warningAmountExceedsBalance",
            "The amount exceeds the available balance. Do you still want to proceed?"
          ),
          showDenyButton: true,
          showCancelButton: true,
          confirmButtonText: t(
            "cashreceiptform.confirmYesSave",
            "Yes, save it"
          ),
          denyButtonText: t(
            "cashreceiptform.denyDoNotSave",
            "No, do not save changes"
          ),
        });

        if (result.isConfirmed) {
          if (editMode && editId) {
            console.log(editMode, editId);

            await apiService.putdata("cashreceipt/", payload, editId);
          } else {
            await apiService.post("cashreceipt/", payload);
          }
          handleClear();
          Swal.fire(t("cashreceiptform.saved", "Saved!"), "", "success");
          fetchInitialData();
        } else if (result.isDenied) {
          Swal.fire(
            t("cashreceiptform.changesNotSaved", "Changes were not saved."),
            "",
            "info"
          );
          handleClear();
        }

        return; // prevent continuing to the default save logic
      }

      // Normal save (if amount is not > balance)
      if (editMode && editId) {
        await apiService.putdata("cashreceipt/", payload, editId);
      } else {
        await apiService.post("cashreceipt/", payload);
      }
      Swal.fire(
        t("cashreceiptform.successTitle", "Success"),
        t("cashreceiptform.savedSuccessfully", "Saved successfully!"),
        "success"
      );
      handleClear();
      fetchInitialData();
    } catch (err) {
      console.error(err);
      setError(
        `${t("cashreceiptform.operationFailed", "Operation failed:")} ${
          err.message
        }`
      );
    } finally {
      setLoading(false);
      setYear();
      loadReceipts();
    }
  };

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
      await apiService.deleteById(`cashreceipt/${id}`);
      Swal.fire(
        t("cashreceiptform.deletedTitle", "Deleted!"),
        t("cashreceiptform.deletedMessage", "Record has been deleted."),
        "success"
      );
      fetchInitialData();
      loadReceipts(); // refresh list
    } catch (err) {
      Swal.fire("Error", "Delete failed", "error");
      console.error(err);
    }
  };

  const handleClear = () => {
    setFormData((prev) => ({
      ...initialFormData,
      voucherNo: isEditMode ? prev.voucherNo : prev.voucherNo,
      date: new Date().toISOString().split("T")[0],
    }));
    setCurrentBalance(null);
    setEditMode(false);
    setError(null);
    setSuccess(null);
    setYear();
  };

  const formatDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  };

  if (loading && !formData.voucherNo && !isEditMode) {
    return (
      <div className="text-center p-5">
        <div className="spinner-border"></div>
        <p>{t("cashreceiptform.formLoading", "Form is loading...")}</p>
      </div>
    );
  }

  return (
    <div className="container-fluid py-3">
      <div className="row mb-3">
        <div className="col-12">
          <h3>
            {editMode
              ? t("cashreceiptform.headingEdit", "Edit Cash Receipt")
              : t("cashreceiptform.headingNew", "New Cash Receipt")}
          </h3>
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb">
              <li className="breadcrumb-item">
                <Link to="/clerk/dashboard">
                  {t("cashreceiptform.transaction", "Transactions")}
                </Link>
              </li>
              <li className="breadcrumb-item active" aria-current="page">
                {editMode
                  ? t("cashreceiptform.editLabel", "Edit")
                  : t("cashreceiptform.newLabel", "New")}{" "}
                {t("cashreceiptform.receiptLabel", "Cash Receipt")}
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
            {t("cashreceiptform.formHeader", "Enter Cash Receipt Details")}
          </h5>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="row g-3 mb-3">
              <div className="col-md-4">
                <label htmlFor="createDate" className="form-label">
                  {t("cashreceiptform.dateLabel", "Date *")}
                </label>
                <input
                  type="date"
                  id="createDate"
                  name="createDate"
                  className="form-control"
                  value={formData.createDate || ""}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>

            <div className="mb-4 bg-light p-3 rounded">
              <h5 className="border-bottom pb-2 mb-3 fw-bold">
                <BiIdCard className="me-2" />
                {t(
                  "cashreceiptform.payerAccountInfo",
                  "Payer Account Information"
                )}
              </h5>
              <div className="row g-3 mb-3">
                <div className="col-md-4">
                  <label htmlFor="custId" className="form-label">
                    {t("cashreceiptform.partyLabel", "Party *")}
                  </label>
                  <select
                    id="custId"
                    name="custId"
                    className="form-select"
                    value={formData.custId}
                    onChange={handleCustomerChange}
                    required
                  >
                    <option value="">
                      {t(
                        "cashreceiptform.selectPartyPlaceholder",
                        "Select Party / Customer"
                      )}
                    </option>
                    {customers.map((cust) => (
                      <option key={cust.custId} value={cust.custId || ""}>
                        {cust.custName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-2">
                  <label className="form-label">
                    {t(
                      "cashreceiptform.partyaccountNumberLabel",
                      "Account No."
                    )}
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
                      {t(
                        "cashreceiptform.partycurrentBalanceLabel",
                        "Current Balance"
                      )}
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
                {t(
                  "cashreceiptform.receiverAccountInfo",
                  "Receiver Account Information"
                )}
              </h5>
              <div className="row g-3 mb-3">
                <div className="col-md-4">
                  <label className="form-label">
                    {t(
                      "cashreceiptform.depositAccountLabel",
                      "Deposit Account"
                    )}
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    value={mainHead.headName}
                    readOnly
                    disabled
                  />
                </div>

                <div className="col-md-2">
                  <label className="form-label">
                    {t(
                      "cashreceiptform.depositaccountNumberLabel",
                      "Account No."
                    )}
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    value={mainHead.headId}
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
                      {t(
                        "cashreceiptform.depositcurrentBalanceLabel",
                        "Current Balance"
                      )}
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      value={mainHeadBalance}
                      readOnly
                      disabled
                    />
                  </div>
                )}
              </div>
            </div>

            {/* <div className="row g-3 mb-3">
              <div className="col-md-6">
                <label htmlFor="custId" className="form-label">प्राप्तकर्ता (पक्ष) *</label>
                <select
                  id="custId" name="custId" className="form-select"
                  value={formData.custId} onChange={handleCustomerChange} required
                >
                  <option value="">पक्ष/ग्राहक निवडा</option>
                  {customers.map(cust => <option key={cust.custId} value={cust.custId}>{cust.custName}</option>)}
                </select>
              </div>

              <div className="col-md-6">
                <label className="form-label">डेबिट खाते</label>
                <input type="text" className="form-control" value="रोख जमा (डीफॉल्ट)" readOnly disabled />
              </div>
            </div> */}

            <h5 className="fw-bold border-top pt-4">
              {t("cashreceiptform.cashDetailsHeading", "Cash Details")}
            </h5>
            <div className="row g-3 mb-3">
              <div className="col-md-3">
                <label htmlFor="amount" className="form-label">
                  {t("cashreceiptform.amountLabel", "Amount *")}
                </label>
                <input
                  type="number"
                  id="amount"
                  name="amount"
                  className="form-control"
                  value={formData.amount}
                  onChange={handleInputChange}
                  placeholder="०.००"
                  step="0.01"
                  min="0.01"
                  required
                />
              </div>

              <div className="col-md-9">
                <label htmlFor="narr" className="form-label">
                  {t("cashreceiptform.purposeLabel", "Description / Purpose *")}
                </label>
                <input
                  type="text"
                  id="narr"
                  name="narr"
                  className="form-control"
                  value={formData.narr}
                  onChange={handleInputChange}
                  placeholder={t(
                    "cashreceiptform.purposePlaceholder",
                    "e.g., Tuition Fee for Class X - July, Advance for Sports Event"
                  )}
                  required
                />
              </div>
            </div>

            <div className="d-flex gap-2 mt-4">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
              >
                <Plus size={16} className="me-1" />
                {loading
                  ? editMode
                    ? t("cashreceiptform.updatingText", "Updating...")
                    : t("cashreceiptform.savingText", "Saving...")
                  : editMode
                  ? t("cashreceiptform.updateButton", "Update Receipt")
                  : t("cashreceiptform.saveButton", "Save Receipt")}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleClear}
                disabled={loading}
              >
                <XCircle size={16} className="me-1" />{" "}
                {t("cashreceiptform.clearButton", "Clear")}
              </button>
            </div>
          </form>
        </div>
      </div>
      {/* ------------------------------------------- */}
      {/* table cash receipts */}
      <div className="card mt-5">
        <div className="card-header">
          <h3 className="mt-4 text-center fw-bold text-primary">
            {t("cashreceiptform.tablecashReceiptsHeading", "Cash Receipts")}
          </h3>
        </div>

        <table className="table table-bordered mt-2">
          <thead>
            <tr>
              <th>{t("cashreceiptform.tableDate", "Date")}</th>
              <th>{t("cashreceiptform.tableCustomer", "Customer")}</th>
              <th>{t("cashreceiptform.tableAmount", "Amount")}</th>
              <th>{t("cashreceiptform.tableNarration", "Narration")}</th>
              <th>{t("cashreceiptform.tableAction", "Action")}</th>
            </tr>
          </thead>

          <tbody>
            {receiptList.map((r) => (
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
                    {t("cashreceiptform.editButton", "Edit")}
                  </button> */}

                  <button
                    className="px-2 py-1 mx-1 btn btn-sm btn-danger"
                    onClick={() => handleDelete(r.entryNo)}
                  >
                    {t("cashreceiptform.deleteButton", "Delete")}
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

export default CashReceiptForm;
