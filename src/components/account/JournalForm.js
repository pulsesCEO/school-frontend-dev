import React, { useEffect, useState } from "react";
import apiService from "../../services/api.service";
import { jwtDecode } from "jwt-decode";
import Swal from "sweetalert2";
import { useLanguage } from "../../services/LanguageContext";

function JournalForm() {
  const udiseNo = jwtDecode(sessionStorage.getItem("token"))?.udiseNo;

  const [sideType, setSideType] = useState("DEBIT"); // default mode
  const [formData, setFormData] = useState({
    tranType: "Journal Payment",
    entryDate: new Date().toISOString().split("T")[0],
    year: "",
    narr: "",
    singleAccount: "",
    singleAmount: "",
    entries: [{ accountId: "", amount: "" }],
  });

  const [parties, setParties] = useState([]);
  const [totals, setTotals] = useState(0);
  const [ledgerData, setLedgerData] = useState([]);
  const [currentBalance, setCurrentBalance] = useState(0);
  const [journalData, setJournalData] = useState([]);
  const { t } = useLanguage();

  useEffect(() => {
    fetchData();
    loadData();
  }, [udiseNo]);

  const fetchData = async () => {
    const response = await apiService.getdata(
      `subheadmaster/getbyudise/${udiseNo}`
    );

    const ledgerRes = await apiService.getdata(`generalledger/${udiseNo}`);
    setLedgerData(ledgerRes.data);

    const filtered = response.data.filter((item) => {
      const headName = item.headId?.headName;
      return (
        headName !== "Bank Accounts" &&
        headName !== "Bank OCC A/c" &&
        headName !== "Bank OD A/c." &&
        item.subheadName !== "Cash In Hand" &&
        item.subheadName !== "Current Period" &&
        item.subheadName !== "Opening Balance"
      );
    });
    setParties(filtered);

    const fy =
      new Date().getMonth() >= 3
        ? `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`
        : `${new Date().getFullYear() - 1}-${new Date().getFullYear()}`;
    setFormData((prev) => ({ ...prev, year: fy }));
  };

  const loadData = async () => {
    try {
      const res = await apiService.getdata(
        `journal/all-transactions/${udiseNo}`
      );
      // setReceiptList(res.data);
      setJournalData(res.data);
      console.log(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  // Prevent duplicate account selection
  const getAvailableAccounts = (index) => {
    return parties.filter((p) => {
      const subheadIdStr = String(p.subheadId);
      const isAlreadySelected = formData.entries.some(
        (ent, i) => i !== index && String(ent.accountId) === subheadIdStr
      );
      const isSameAsSingle =
        String(formData.singleAccount) === String(p.subheadId);
      return !isAlreadySelected && !isSameAsSingle;
    });
  };

  const handleSideChange = (e) => {
    const type = e.target.value;
    setSideType(type);
    setFormData({
      tranType: "Journal Payment",
      entryDate: new Date().toISOString().split("T")[0],
      year: formData.year,
      narr: "",
      singleAccount: "",
      singleAmount: "",
      entries: [{ accountId: "", amount: "" }],
    });
    setTotals(0);
  };

  const calculateCurrentBalance = (selectedId) => {
    const selectedParty = parties.find(
      (p) => p.subheadId === Number(selectedId)
    );
    if (!selectedParty) return 0;

    const opening = ledgerData.find(
      (b) =>
        b.entryType === "Opening Balance" &&
        b.subhead.subheadId === selectedParty.subheadId
    );

    let openingBal = 0;
    let totalCr = 0;
    let totalDr = 0;

    const relatedTx = ledgerData.filter(
      (b) =>
        [
          "Journal Payment",
          "Bank Payment",
          "Cash Payment",
          "Cash Receipt",
          "Bank Receipt",
        ].includes(b.entryType) &&
        b.subhead.subheadId === selectedParty.subheadId
    );

    relatedTx.forEach((tx) => {
      totalCr += tx.crAmt;
      totalDr += tx.drAmt;
    });

    if (selectedParty.headId.bookSideMaster.booksideName === "Liabilities") {
      openingBal = opening?.crAmt || 0;
      return openingBal + totalCr - totalDr;
    }

    if (selectedParty.headId.bookSideMaster.booksideName === "Asset") {
      openingBal = opening?.drAmt || 0;
      return openingBal + totalDr - totalCr;
    }

    return opening?.drAmt || 0;
  };

  const handleEntryChange = (index, field, value) => {
    setFormData((prev) => {
      const updated = [...prev.entries];
      updated[index] = { ...updated[index], [field]: value };
      const updatedForm = { ...prev, entries: updated };

      const total = updated.reduce(
        (sum, e) => sum + (parseFloat(e.amount) || 0),
        0
      );
      setTotals(total);

      return updatedForm;
    });
  };

  const calculateTotals = (entries) => {
    const total = entries.reduce(
      (sum, e) => sum + (parseFloat(e.amount) || 0),
      0
    );
    setTotals(total);
  };

  const addEntry = () => {
    setFormData((prev) => ({
      ...prev,
      entries: [...prev.entries, { accountId: "", amount: "" }],
    }));
  };

  const removeEntry = (index) => {
    const updated = formData.entries.filter((_, i) => i !== index);
    setFormData({ ...formData, entries: updated });
    calculateTotals(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (parseFloat(formData.singleAmount) !== totals) {
      Swal.fire(
        "Error",
        t(
          "journal.totalamt",
          "The total amount of Debit and Credit must be the same!"
        ),
        "error"
      );
      return;
    }

    const payload = {
      ...formData,
      sideType,
      schoolUdise: udiseNo,
    };

    await apiService.post("journal/", payload);
    Swal.fire(
      "Success",
      t("journal.sucessave", "Journal Voucher successfully saved!"),
      "success"
    );
    handleSideChange({ target: { value: sideType } });
    loadData();
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: t("journal.deleteConfirmTitle", "Are you sure?"),
      text: t(
        "journal.deleteConfirmText",
        "This record will be permanently deleted!"
      ),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t("journal.deleteConfirmButton", "Yes, delete"),
      cancelButtonText: t("journal.deleteCancelButton", "Cancel"),
    });

    if (!result.isConfirmed) return;

    try {
      await apiService.deleteById(`journal/${id}`);
      Swal.fire(
        t("journal.deletedTitle", "Deleted!"),
        t("journal.deletedMessage", "Record has been deleted."),
        "success"
      );
      loadData();
      fetchData();
    } catch (err) {
      Swal.fire("Error", "Delete failed", "error");
      console.error(err);
    }
  };

  const isBalanced =
    parseFloat(formData.singleAmount) === totals &&
    totals > 0 &&
    formData.singleAccount &&
    formData.entries.every((e) => e.accountId && e.amount);

  const formatDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  };

  return (
    <div className="container mt-4">
      <div className="row justify-content-center">
        <div className="col-lg-10">
          <div className="card shadow">
            <div className="card-header bg-primary text-white">
              <h3 className="card-title mb-0">
                <i className="fas fa-file-invoice me-2"></i>{" "}
                {t("journal.jrvoucher", "Journal Voucher")}
              </h3>
            </div>

            <div className="card-body">
              {/* Mode Selection */}
              <div className="mb-4">
                <label className="form-label fw-bold">
                  {t("journal.selectrerdtype", "Select a record type")}
                </label>
                <select
                  className="form-select"
                  value={sideType}
                  onChange={handleSideChange}
                >
                  <option value="CREDIT">
                    {t("journal.multiplecred", "Multiple Credit → One Debit")}
                  </option>
                  <option value="DEBIT">
                    {t("journal.multipledeb", "Many Debit → One Credit")}
                  </option>
                </select>

                <div className="form-text text-muted mt-2">
                  <strong>{t("journal.note", "Note:")}</strong>
                  <ul className="mt-2 mb-0 ps-3">
                    <li>
                      {t("journal.ifone", "If one")} <strong>Debit</strong>{" "}
                      {t("journal.acc&many", "account and many more")}{" "}
                      <strong>Credit</strong>{" "}
                      {t("journal.ifareaccs", "if there are accounts")}
                      <strong>
                        {t(
                          "journal.multiplecred",
                          "Multiple Credit → One Debit"
                        )}
                      </strong>
                      {t("journal.select", "select")}.
                    </li>
                    <li>
                      {t("journal.ifone", "If one")}
                      <strong>Credit</strong>
                      {t("journal.acc&many", "account and many more")}{" "}
                      <strong>Debit</strong>{" "}
                      {t("journal.ifareaccs", "if there are accounts")}
                      <strong>
                        {t("journal.multipledeb", "Many Debit → One Credit")}
                      </strong>{" "}
                      {t("journal.select", "select")}.
                    </li>
                  </ul>
                </div>
              </div>

              <form onSubmit={handleSubmit}>
                {/* Date & Account Selection */}

                <div className="col-md-4">
                  <label htmlFor="entryDate" className="form-label fw-bold">
                    {t("journal.date", "Date")}{" "}
                    <span className="text-danger">*</span>
                  </label>
                  <input
                    type="date"
                    id="entryDate"
                    name="entryDate"
                    className="form-control"
                    value={formData.entryDate}
                    readOnly
                  />
                </div>
                <div className="mb-4 mt-4 bg-light p-3 rounded">
                  <div className="row mb-4 ">
                    <div className="col-md-4">
                      <label className="form-label fw-bold">
                        {sideType === "CREDIT"
                          ? t("journal.debeacc", "Debit Account")
                          : t("journal.credacc", "Credit account")}{" "}
                        <span className="text-danger">*</span>
                      </label>
                      <select
                        className="form-select"
                        value={formData.singleAccount}
                        onChange={async (e) => {
                          const value = e.target.value;
                          const balance = calculateCurrentBalance(value);
                          setFormData({ ...formData, singleAccount: value });
                          setCurrentBalance(balance);
                        }}
                        required
                      >
                        <option value="">
                          {t("journal.selectacc", "Select an account")}
                        </option>
                        {parties
                          .filter(
                            (p) =>
                              !formData.entries.some(
                                (ent) =>
                                  String(ent.accountId) === String(p.subheadId)
                              )
                          )
                          .map((p) => (
                            <option key={p.subheadId} value={p.subheadId}>
                              {p.subheadName}
                            </option>
                          ))}
                      </select>
                    </div>

                    <div className="col-md-4">
                      <label className="form-label fw-bold">
                        {t("journal.totalamt", "total amount")}
                      </label>
                      <input
                        type="number"
                        className="form-control"
                        value={formData.singleAmount}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            singleAmount: e.target.value,
                          })
                        }
                        required
                      />
                    </div>

                    <div className="col-md-4">
                      <label className="form-label fw-bold">
                        {t("journal.currbal", "Current balance")}
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        value={currentBalance.toFixed(2)}
                        readOnly
                      />
                    </div>
                  </div>
                </div>

                {/* Entry Table */}
                <div className="mb-4 bg-light p-3 rounded">
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h5 className="fw-bold mb-0">
                      {sideType === "CREDIT"
                        ? t("journal.credrecord", "Credit records")
                        : t("journal.debentry", "Debit Entries")}
                    </h5>
                    <button
                      type="button"
                      className="btn btn-success btn-sm"
                      onClick={addEntry}
                    >
                      <i className="fas fa-plus me-1"></i>{" "}
                      {t("journal.addnote", "Add note")}
                    </button>
                  </div>

                  <div className="table-responsive">
                    <table className="table table-bordered table-hover">
                      <thead className="table-light">
                        <tr>
                          <th>{t("journal.account", "Account")}</th>
                          <th>{t("journal.amount", "Amount")}</th>
                          <th>{t("journal.action", "Action")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {formData.entries.map((entry, index) => (
                          <tr key={index}>
                            <td>
                              <select
                                className="form-select"
                                value={entry.accountId}
                                onChange={(e) =>
                                  handleEntryChange(
                                    index,
                                    "accountId",
                                    e.target.value
                                  )
                                }
                                required
                              >
                                <option value="">
                                  {t("journal.selectacc", "Select an account")}
                                </option>
                                {getAvailableAccounts(index).map((p) => (
                                  <option key={p.subheadId} value={p.subheadId}>
                                    {p.subheadName}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td>
                              <input
                                type="number"
                                className="form-control text-end"
                                placeholder="0.00"
                                value={entry.amount}
                                onChange={(e) =>
                                  handleEntryChange(
                                    index,
                                    "amount",
                                    e.target.value
                                  )
                                }
                                required
                              />
                            </td>
                            <td className="text-center">
                              {formData.entries.length > 1 && (
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm"
                                  onClick={() => removeEntry(index)}
                                >
                                  <i className="fas fa-trash me-1"></i>{" "}
                                  {t("journal.remove", "Remove")}
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="table-secondary">
                        <tr>
                          <td className="fw-bold text-end">
                            {t("journal.total", "Total")}
                          </td>
                          <td className="fw-bold text-end">
                            ₹{totals.toFixed(2)}
                          </td>
                          <td></td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>

                {/* Narration */}
                <div className="mb-4">
                  <label htmlFor="narr" className="form-label fw-bold">
                    {t("journal.explation", "Explanation")}
                  </label>
                  <textarea
                    id="narr"
                    className="form-control"
                    rows="3"
                    placeholder={t(
                      "journal.journalentry",
                      "Enter an explanation for this journal entry..."
                    )}
                    value={formData.narr}
                    onChange={(e) =>
                      setFormData({ ...formData, narr: e.target.value })
                    }
                  ></textarea>
                </div>

                {/* Submit */}
                <div className="d-flex justify-content-between">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() =>
                      handleSideChange({ target: { value: sideType } })
                    }
                  >
                    <i className="fas fa-undo me-1"></i>{" "}
                    {t("journal.reset", "Reset")}
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={!isBalanced}
                  >
                    <i className="fas fa-check me-1"></i>{" "}
                    {t("journal.saventry", "Save the entry")}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>

      <div className="card mt-5 mb-5">
        <div className="card-header">
          <h3 className="mt-4 text-center fw-bold text-primary">
            {t("journal.tablecashReceiptsHeading", "journal Vouchars")}
          </h3>
        </div>

        <table className="table table-bordered mt-2">
          <thead>
            <tr>
              <th>{t("journal.tableDate", "Date")}</th>
              {/* <th>{t("journal.tableCustomer", "Customer")}</th> */}
              <th>{t("journal.tableCreaditAccount", "Creadit Account")}</th>
              <th>{t("journal.tableDebitAccount", "Debit Account")}</th>
              <th>{t("journal.tableAmount", "Amount")}</th>
              <th>{t("journal.tableNarration", "Narration")}</th>
              <th>{t("journal.tableAction", "Action")}</th>
            </tr>
          </thead>

          <tbody>
            {journalData.map((r) => {
              // Calculate totals based on the provided structure
              const totalCredit = r.crEntries.reduce(
                (sum, cr) => sum + (cr.amount || 0),
                0
              );

              const totalDebit = r.drEntries.reduce(
                (sum, dr) => sum + (dr.amount || 0),
                0
              );

              // Only one should show in Amount column
              const amountToShow = totalCredit > 0 ? totalCredit : totalDebit;

              return (
                <tr key={r.transactionKey}>
                  <td>{formatDate(r.entryDate)}</td>

                  {/* CREDIT ENTRIES */}
                  <td>
                    {r.crEntries.map((cr) => (
                      <span key={cr.subheadId.subheadId}>
                        {cr.subheadId.subheadName} ₹({cr.amount}),
                        <br />
                      </span>
                    ))}
                  </td>

                  {/* DEBIT ENTRIES */}
                  <td>
                    {r.drEntries.map((dr) => (
                      <span key={dr.subheadId.subheadId}>
                        {dr.subheadId.subheadName} ₹({dr.amount}),
                      </span>
                    ))}
                  </td>

                  {/* ONLY ONE AMOUNT → CREDIT or DEBIT */}
                  <td>
                    <b>{amountToShow}</b>
                  </td>

                  <td>{r.narr}</td>

                  <td>
                    <button
                      className="px-2 py-1 mx-1 btn btn-sm btn-danger"
                      onClick={() => handleDelete(r.transactionKey)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default JournalForm;
