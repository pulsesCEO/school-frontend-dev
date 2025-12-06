import React, { useState, useEffect } from "react";
import { Edit, Trash2, Save, XCircle, PlusCircle } from "lucide-react";
// import { Link } from 'react-router-dom'; // Not used, can be removed if not planned
import { jwtDecode } from "jwt-decode";
import apiService from "../../services/api.service";
import showAlert from "../../services/alert";
import mandatoryFields from "../../services/mandatoryField";
import numberService from "../../services/number.validation";
import AccountTypeAddModalForm from "./AccountTypeAddModalForm";
// import AccountTypeAddModal from "./AccountTypeAddModal";
import {  useLanguage } from '../../services/LanguageContext';

const initialFormData = {
  id: null,
  bankName: "",
  accountNumber: "",
  headId: null,
  accounttype: "",
  branchName: "",
  ifscCode: "",
  address: "",
};

const isMarathi = (text) =>
  /^[\u0900-\u097F\u200C\u200D\s.,'"\-!?()]*$/.test(text || "");

const BankMasterForm = () => {
  const [formData, setFormData] = useState(initialFormData);
  const [errors, setErrors] = useState({});
  const [bankList, setBankList] = useState([]);
  const [accountType, setAccountType] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null); // For general component errors
  const [formError, setFormError] = useState(null); // For form submission errors
  const [formSuccess, setFormSuccess] = useState(null); // For form submission success
  const [searchTerm, setSearchTerm] = useState("");
  const [heads, setHeads] = useState([]);
  const udiseNo = sessionStorage.getItem("token")
    ? jwtDecode(sessionStorage.getItem("token"))?.udiseNo
    : null;

  useEffect(() => {
    if (udiseNo) {
      fetchBanks();
      fetchAccountType();
      fetchHeads();
    } else {
      setError("Udise No. not found. Cannot fetch data.");
    }
  }, [udiseNo]); // Add udiseNo as a dependency

   const { t} = useLanguage();

  const fetchBanks = async () => {
    setLoading(true);
    try {
      const response = await apiService.getdata(`bank/byudiseno/${udiseNo}`);
      setBankList(response.data || []); // Ensure it's an array
    } catch (err) {
      setError(
  t('bankmaster.probininfo', 'There was a problem retrieving bank information:') + ` ${err.message}`
);

      setBankList([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchHeads = async () => {
    if (!udiseNo) {
      setHeads([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const heads = await apiService.getdata("headmaster/");
      console.log(heads.data);
      const filter = (heads.data || []).filter(
        (e) =>
          e.headName === "Bank OCC A/c" ||
          e.headName === "Bank OD A/c." ||
          e.headName === "Bank Accounts"
      );
      setHeads(filter);
    } catch (err) {
      setError(`Failed to fetch customers: ${err.message}`);
      setHeads([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchAccountType = async () => {
    try {
      const data = await apiService.getdata(`accounttype/byudiseno/${udiseNo}`);
      setAccountType(data.data || []); // Ensure it's an array
    } catch (error) {
      console.error("Error fetching account types:", error);
      setAccountType([]);
    }
  };

  const validateField = (name, value) => {
    let message = "";
    if (name === "bankName") {
      if (!value.trim()) message = t('bankmaster.banknamereq','Bank name is required.')
      else if (!isMarathi(value)) message = t('bankmaster.marathionly','The name of the bank should be in Marathi only.')
      // else if (
      //   bankList.some(
      //     (b) => b.bankname === value && (!isEditing || b.id !== formData.id)
      //   )
      // ) {
      //   message = "हे बँक नाव आधीपासून अस्तित्वात आहे.";
      // }
    }
    if (name === "accountNumber") {
      const numberRegex = /^[0-9]+$/;
      if (!value.trim()) message = t('bankmaster.accnoreq','Account number is required')
      else if (
        bankList.some(
          (b) => b.accountno === value && (!isEditing || b.id !== formData.id)
        )
      ) {
        message = t('bankmaster.accnoexists','This account number already exists.')
      }
    }

    if (name === "headId" && !value) {
      message = t('bankmaster.headreq','Head is required')
    }

    if (name === "accounttype" && !value) {
      message = t('bankmaster.acctypereq','Account type is required.')
    }
    if (name === "branchName") {
      if (!value.trim()) message = t('bankmaster.branchnamereq','Branch name is required.')
      else if (value && !isMarathi(value))
        message = t('bankmaster.areamarathionly','This area should be in Marathi only.')
    }
    if (name === "address") {
      if (!value.trim()) message = t('bankmaster.addressreq','Address is required.')
      else if (value && !isMarathi(value))
        message = t('bankmaster.areamarathionly','This area should be in Marathi only.')
    }
    if (name === "ifscCode") {
      const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
      if (!value.trim()) message = t('bankmaster.ifscreq','IFSC code is required.')
      else if (
        !numberService.validateByPattern(value.toUpperCase(), ifscRegex, 11)
      ) {
        message = t('bankmaster.ifscnotcorrect','IFSC code is not correct. (e.g. SBIN0001234)')
      } else if (
        bankList.some(
          (b) =>
            b.ifsccode === value.toUpperCase() &&
            (!isEditing || b.id !== formData.id)
        )
      ) {
        message = t('bankmaster.ifscalreadyexists','This IFSC code already exists.')
      }
    }
    return message;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    let processedValue = value;
    if (name === "ifscCode") {
      processedValue = value.toUpperCase();
    }
    const fieldError = validateField(name, processedValue);
    setErrors({ ...errors, [name]: fieldError });
    setFormData({ ...formData, [name]: processedValue });
    setFormError(null);
    setFormSuccess(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    let formIsValid = true;
    const newErrors = {};
    const fieldsToValidate = [
      "bankName",
      "accountNumber",
      "accounttype",
      "branchName",
      "ifscCode",
      "address",
    ];

    fieldsToValidate.forEach((field) => {
      const message = validateField(field, formData[field]);
      if (message) {
        newErrors[field] = message;
        formIsValid = false;
      }
    });

    setErrors(newErrors);

    if (!formIsValid) {
      showAlert.sweetAlert(
        t('bankmaster.error','Error!'),
        t('bankmaster.checkerror','Please check and correct the errors in the form.'),
        "error"
      );
      return;
    }

    const bankDto = {
      id: formData.id,
      bankname: formData.bankName.trim(),
      accountno: formData.accountNumber.trim(),
      accounttype: formData.accounttype, // This should be the ID
      headId: formData.headId,
      branch: formData.branchName.trim(),
      ifsccode: formData.ifscCode.trim().toUpperCase(),
      address: formData.address.trim(),
      udiseNo,
    };

    try {
      setLoading(true);
      if (isEditing) {
        await apiService.put(`bank/${bankDto.id}`, bankDto);
        setFormSuccess(t('bankmaster.bankinfosucess','Bank information updated successfully'));
        showAlert.sweetAlert(t('bankmaster.bankinfosucess','Bank information updated successfully'), "success");
      } else {
        const result = await showAlert.confirmBox2(t('bankmaster.saveinfo','Do you want to save the information?'));
        if (result.isConfirmed) {
          await apiService.postdata("bank/", bankDto);
          setFormSuccess(t('bankmaster.savedsucess','Bank information saved successfully.'));
          showAlert.sweetAlert(t('bankmaster.sucessinfosave','"Successful", "Bank information saved."'), "success");
        } else {
          setLoading(false);
          return; // User cancelled
        }
      }
      handleClear(); // Clear form and errors
      fetchBanks(); // Refresh the list
    } catch (err) {
      const apiErrorMessage = err.response?.data?.message || err.message;
      setFormError(`${t('bankmaster.error', 'Error!')} ${apiErrorMessage}`);
      showAlert.sweetAlert(t('bankmaster.error','Error!'), `${t('bankmaster.error', 'Error!')} ${apiErrorMessage}`, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (bank) => {
    setIsEditing(true);
    setFormData({
      id: bank.id,
      bankName: bank.bankname || "",
      accountNumber: bank.accountno || "",
      accounttype: bank.accounttype?.accountTypeId || "",
      branchName: bank.branch || "",
      ifscCode: bank.ifsccode || "",
      address: bank.address || "",
    });
    setErrors({}); // Clear previous validation errors
    setFormError(null);
    setFormSuccess(null);
    window.scrollTo(0, 0); // Scroll to top to see the form
  };

  const handleDelete = async (id, name) => {
   const result = await showAlert.confirmBox(
  t('bankmaster.deletebank', `Do you want to delete the bank "${name}"?`));
    if (result.isConfirmed) {
      try {
        setLoading(true);
        setFormError(null);
        setFormSuccess(null); // Clear any form messages
        await apiService.deletedata(`bank/${id}`);
        showAlert.sweetAlert(
          t('bankmaster.deleted','Deleted'),
          t('bankmaster.deletescuess', `The bank "${name}" was successfully deleted.`),
          "success"
        );
        fetchBanks(); // Refresh list
        if (formData.id === id) {
          // If deleting the bank currently in form
          handleClear();
        }
      } catch (err) {
        const apiErrorMessage = err.response?.data?.message || err.message;
        setError(t('bankmaster.deletenot', `Could not delete bank: ${apiErrorMessage}`)); // Use general error for list operations
        showAlert.sweetAlert(
          t('bankmaster.error', 'Error!'),
          t('bankmaster.deletenot', `Could not delete bank: ${apiErrorMessage}`),
          "error"
        );
      } finally {
        setLoading(false);
      }
    }
  };

  const handleClear = () => {
    setFormData(initialFormData);
    setIsEditing(false);
    setErrors({});
    setFormError(null);
    setFormSuccess(null);
  };

  const filteredBankList = bankList.filter(
    (bank) =>
      (bank.bankname &&
        bank.bankname.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (bank.accountno && bank.accountno.includes(searchTerm)) ||
      (bank.ifsccode &&
        bank.ifsccode.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  if (!udiseNo && !error) {
    return (
      <div className="container py-4" style={{ maxWidth: "1000px" }}>
        <div className="alert alert-warning text-center">
          {t('bankmaster.usdno','The UDS number is loading or unavailable.')}
        </div>
      </div>
    );
  }

  return (
    <div className="container py-4" style={{ maxWidth: "1000px" }}>
      <h3 className="text-center mb-4 fw-bold text-primary">{t('bankmaster.master','Bank Master')}</h3>

      {/* General Error Display (e.g., for fetch issues) */}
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
            aria-label="Close"
          ></button>
        </div>
      )}

      {/* Form Card */}
      <div className="card shadow-sm mb-4 border-light rounded-3">
        <div className="card-header bg-light py-3">
          <h5 className="mb-0 d-flex align-items-center">
            {isEditing ? (
              <>
                <Edit size={20} className="me-2 text-primary" /> {t('bankmaster.acquisition','Bank acquisition')}
              </>
            ) : (
              <>
                <PlusCircle size={20} className="me-2 text-primary" /> {t('bankmaster.newbank','New Bank')}
              </>
            )}
          </h5>
        </div>
        <div className="card-body p-lg-4 p-3">
          {/* Form-specific success/error messages */}
          {formError && (
            <div className="alert alert-danger small py-2">{formError}</div>
          )}
          {formSuccess && (
            <div className="alert alert-success small py-2">{formSuccess}</div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="row g-3">
              <div className="col-md-5">
                <label htmlFor="bankName" className="form-label fw-medium">
                  {t('bankmaster.bankname','Bank name')}{mandatoryFields()}
                </label>
                <input
                  id="bankName"
                  name="bankName"
                  value={formData.bankName}
                  onChange={handleInputChange}
                  className={`form-control ${
                    errors.bankName ? "is-invalid" : ""
                  }`}
                  placeholder={t('bankmaster.nameexample','E.g. State Bank of India')}
                />
                {errors.bankName && (
                  <div className="invalid-feedback">{errors.bankName}</div>
                )}
              </div>
              <div className="col-md-4">
                <label htmlFor="accountNumber" className="form-label fw-medium">
                  {t('bankmaster.accountno','Account No')}{mandatoryFields()}
                </label>
                <input
                  id="accountNumber"
                  name="accountNumber"
                  value={formData.accountNumber}
                  onChange={handleInputChange}
                  className={`form-control ${
                    errors.accountNumber ? "is-invalid" : ""
                  }`}
                  maxLength="16"
                  placeholder={t('bankmaster.accountnoex','E.g. 1234567890001234')}
                  type="text" // Keep as text to allow leading zeros, validation is manual
                  inputMode="numeric" // Hint for mobile keyboards
                />
                {errors.accountNumber && (
                  <div className="invalid-feedback">{errors.accountNumber}</div>
                )}
              </div>
              <div className="col-12 col-md-3">
                <label
                  htmlFor="headId"
                  className="form-label small fw-bold mb-1"
                >
                  {t('bankmaster.head','Head')}
                </label>
                <select
                  className={`form-select ${errors.headId ? "is-invalid" : ""}`}
                  id="headId"
                  name="headId"
                  value={formData.headId}
                  onChange={handleInputChange}
                  disabled={loading || heads.length === 0}
                >
                  <option value="">{t('bankmaster.headselect','Select the Head')}</option>
                  {heads.map((head) => (
                    <option key={head.headId} value={head.headId}>
                      {head.headName}
                    </option>
                  ))}
                </select>
                {errors.headId && (
                  <div className="invalid-feedback small">{errors.headId}</div>
                )}
              </div>
              <div className="col-md-4">
                <label htmlFor="accounttype" className="form-label fw-medium">
                  {t('bankmaster.accountType','Account type')}{mandatoryFields()}
                </label>
                <div className="d-flex gap-2">
                  <select
                    id="accounttype"
                    name="accounttype"
                    value={formData.accounttype}
                    onChange={handleInputChange}
                    className={`form-select ${
                      errors.accounttype ? "is-invalid" : ""
                    }`}
                  >
                    <option value="">{t('bankmaster.selectType','Select type')}</option>
                    {Array.isArray(accountType) &&
                      accountType.map((type) => (
                        <option
                          key={type.accountTypeId}
                          value={type.accountTypeId}
                        >
                          {type.name}
                        </option>
                      ))}
                  </select>

                  {/* ADD BUTTON */}
                  <button
                    type="button"
                    className="btn btn-outline-success"
                    data-bs-toggle="modal"
                    data-bs-target="#addAccountTypeModal"
                    title={t('bankmaster.newacctype','Add a new account type')}
                  >
                    +
                  </button>
                </div>
                {errors.accounttype && (
                  <div className="invalid-feedback d-block">
                    {errors.accounttype}
                  </div>
                )}
              </div>

              <div className="col-md-4">
                <label htmlFor="branchName" className="form-label fw-medium">
                  {t('bankmaster.branch','Branch')}{mandatoryFields()}
                </label>
                <input
                  id="branchName"
                  name="branchName"
                  value={formData.branchName}
                  onChange={handleInputChange}
                  className={`form-control ${
                    errors.branchName ? "is-invalid" : ""
                  }`}
                  placeholder={t('bankmaster.branchexample','E.g. Pune')}
                />
                {errors.branchName && (
                  <div className="invalid-feedback">{errors.branchName}</div>
                )}
              </div>
              <div className="col-md-4">
                <label htmlFor="ifscCode" className="form-label fw-medium">
                  {t('bankmaster.ifscode','IFSC code')}{mandatoryFields()}
                </label>
                <input
                  id="ifscCode"
                  name="ifscCode"
                  value={formData.ifscCode}
                  onChange={handleInputChange}
                  className={`form-control text-uppercase ${
                    errors.ifscCode ? "is-invalid" : ""
                  }`}
                  maxLength="11"
                  placeholder={t('bankmaster.ifscodexample','Eg. SBIN0001234')}
                />
                {errors.ifscCode && (
                  <div className="invalid-feedback">{errors.ifscCode}</div>
                )}
              </div>
              <div className="col-md-12">
                {" "}
                {/* Changed to full width for address */}
                <label htmlFor="address" className="form-label fw-medium">
                  {t('bankmaster.address','Address')}{mandatoryFields()}
                </label>
                <textarea // Using textarea for address
                  id="address"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  className={`form-control ${
                    errors.address ? "is-invalid" : ""
                  }`}
                  placeholder={t('bankmaster.addressexample','E.g. Shivaji Nagar, Pune, Maharashtra')}
                  rows="2"
                />
                {errors.address && (
                  <div className="invalid-feedback">{errors.address}</div>
                )}
              </div>
            </div>
            <div className="d-flex mt-4 pt-3 gap-2 border-top">
              <button
                type="submit"
                className="btn btn-primary px-3"
                disabled={loading}
              >
                <Save size={18} className="me-2" />
                {loading
                  ? t('bankmaster.saving','Saving...')
                  : isEditing
                  ? t('bankmaster.update','Update')
                  : t('bankmaster.save','Save')}
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary px-3"
                onClick={handleClear}
                disabled={loading}
              >
                <XCircle size={18} className="me-2" />
                {isEditing ? t('bankmaster.cancel','Cancel') : t('bankmaster.cleanup','Clean up')}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Bank List Card */}
      <div className="card shadow-sm border-light rounded-3">
        <div className="card-header bg-light py-3 d-flex justify-content-between align-items-center">
          <h5 className="mb-0">{t('bankmaster.registerbank','Registered Banks')}</h5>
          <input
            type="text"
            className="form-control form-control-sm w-auto"
            placeholder={t('bankmaster.search','Search (Name, Account No., IFSC)')}
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setError(null);
            }} // Clear general error on search
            style={{ maxWidth: "280px" }}
          />
        </div>
        <div className="card-body p-0">
          {
            loading && bankList.length === 0 ? (
              <div className="text-center p-4">
                <div
                  className="spinner-border text-primary spinner-border-sm me-2"
                  role="status"
                >
                  <span className="visually-hidden">Loading...</span>
                </div>
                {t('bankmaster.loading','Loading...')}
              </div>
            ) : !loading && bankList.length === 0 && !error ? (
              <p className="p-4 text-center text-muted mb-0">
                {t('bankmaster.notregister','No bank has been registered yet. Please')}{" "}
                <a
                  href="#bankName"
                  onClick={() => document.getElementById("bankName")?.focus()}
                  className="text-decoration-none"
                >
                  {t('bankmaster.addnewbank','Add a new bank')}
                </a>
                .
              </p>
            ) : !loading &&
              filteredBankList.length === 0 &&
              bankList.length > 0 ? (
              <p className="p-4 text-center text-muted mb-0">
                {t('bankmaster.matchsearchnotfound','No banks were found that match your search.')}
              </p>
            ) : filteredBankList.length > 0 ? (
              <div className="table-responsive">
                <table className="table table-hover table-striped table-bordered mb-0 align-middle">
                  <thead className="table-light small">
                    <tr>
                      <th scope="col">{t('bankmaster.bankname','Bank name')}</th>
                      <th scope="col">{t('bankmaster.accountno','Account No')}</th>
                      <th scope="col">{t('bankmaster.accountType','Account type')}</th>
                      <th scope="col">{t('bankmaster.branch','Branch')}</th>
                      <th scope="col">{t('bankmaster.ifscode','IFSC code')}</th>
                      <th scope="col" style={{ minWidth: "150px" }}>
                       {t('bankmaster.address','Address')}
                      </th>
                      <th
                        scope="col"
                        className="text-center"
                        style={{ width: "100px" }}
                      >
                       {t('bankmaster.action','Action')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="small">
                    {filteredBankList.map((bank) => (
                      <tr key={bank.id}>
                        <td>{bank.bankname}</td>
                        <td>{bank.accountno}</td>
                        <td>
                          {bank.accounttype?.name || (
                            <span className="text-muted">N/A</span>
                          )}
                        </td>
                        <td>{bank.branch}</td>
                        <td>{bank.ifsccode}</td>
                        <td>{bank.address}</td>
                        <td className="text-center">
                          <div className="btn-group btn-group-sm" role="group">
                            <button
                              type="button"
                              className="btn btn-outline-primary border-end-0" // Removed right border for seamless group
                              onClick={() => handleEdit(bank)}
                              title={t('bankmaster.edit','Edit')}
                            >
                              <Edit size={16} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-danger"
                              onClick={() =>
                                handleDelete(bank.id, bank.bankname)
                              }
                              title={t('bankmaster.delete','delete')}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null /* Fallback for other states, e.g. initial load or error state handled above */
          }
        </div>
        {bankList.length > 0 && (
          <div className="card-footer text-muted small bg-light border-top py-2">
            {filteredBankList.length === bankList.length
              ? t('bankmaster.total', 'Total') + ` ${bankList.length} ` + t('bankmaster.areregister', 'Banks are registered.')
            : t('bankmaster.total', 'Total') + ` ${bankList.length} ` + t('bankmaster.ofthebank', 'of the banks') + ` ${filteredBankList.length} `+t('bankmaster.bankshown', 'banks are shown.')}
          </div>
        )}
      </div>

      {/* Account Type Add Modal */}
      <div
        className="modal fade"
        id="addAccountTypeModal"
        tabIndex="-1"
        aria-labelledby="addAccountTypeModalLabel"
        aria-hidden="true"
      >
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title" id="addAccountTypeModalLabel">
               {t('bankmaster.addnewtype','Add a new account type')}
              </h5>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
                aria-label="Close"
              ></button>
            </div>
            <div className="modal-body">
              <AccountTypeAddModalForm onSuccess={fetchAccountType} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BankMasterForm;
