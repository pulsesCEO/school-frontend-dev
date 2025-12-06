import React, { useState } from "react";
import apiService from "../../services/api.service";
import Swal from "sweetalert2";
import { jwtDecode } from "jwt-decode";
import * as bootstrap from "bootstrap";
import {  useLanguage } from '../../services/LanguageContext';

const AccountTypeAddModalForm = ({ onSuccess }) => {
  const [accountType, setAccountType] = useState("");
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const udiseNo = jwtDecode(sessionStorage.getItem("token"))?.udiseNo;

  const isOnlyMarathi = (input) => /^[\u0900-\u097F\s.,'_-]+$/.test(input);

  const handleChange = (e) => {
    const value = e.target.value;
    setAccountType(value);
    setErrors({});
  };
  const { t} = useLanguage();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = accountType.trim();

    // Validation
    if (!trimmed) {
      setErrors({ accountType: t('addmodalform.acctypereq','Account type required') });
      return;
    }
    if (!isOnlyMarathi(trimmed)) {
      const lang = sessionStorage.getItem("language") || "en";
      setErrors({
        accountType:
        lang === "mr" ?
          "कृपया केवळ मराठी भाषा वापरा. भाषा बदलण्यासाठी Windows + Space दाबा."
          : ""
      });
      return;
    }

    const confirm = await Swal.fire({
      title: t('addmodalform.acctypesave','Do you want to save the account type?'),
      showCancelButton: true,
      confirmButtonText: t('addmodalform.yes','Yes'),
      cancelButtonText: t('addmodalform.no','No'),
      icon: "question",
    });

    if (!confirm.isConfirmed) return;

    try {
      setLoading(true);
      const payload = {
        name: trimmed,
        udiseNo,
      };
      await apiService.postdata("accounttype/", payload);
      Swal.fire(t('addmodalform.sucess','"Success!", "Account type saved."'), "success");
      setAccountType("");
      if (onSuccess) onSuccess(); // Refresh list in BankMasterForm
      // Close modal
      const modal = bootstrap.Modal.getInstance(
        document.getElementById("addAccountTypeModal")
      );
      modal.hide();
    } catch (err) {
      Swal.fire(t('addmodalform.error','"Error!", "There was a problem saving the account type."'), "error");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="mb-3">
        <label className="form-label fw-medium">{t('addmodalform.acctypename','Account type name')}</label>
        <input
          type="text"
          className={`form-control ${
            errors.accountType ? "is-invalid" : ""
          }`}
          value={accountType}
          onChange={handleChange}
          placeholder= {t('addmodalform.example','E.g. Current account')}
        />
        {errors.accountType && (
          <div className="invalid-feedback">{errors.accountType}</div>
        )}
      </div>
      <div className="text-end">
        <button
          type="submit"
          className="btn btn-primary"
          disabled={loading || !accountType.trim()}
        >
          {loading ? t('addmodalform.saving','Saving...') : t('addmodalform.save','Save')}
        </button>
      </div>
    </form>
  );
};

export default AccountTypeAddModalForm;
