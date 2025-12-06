import React, { useState, useEffect } from "react";
import Swal from "sweetalert2";
import { useLanguage } from "../services/LanguageContext";

const TehsilModal = ({ show, onClose, onSave, allDistricts, tehsilData }) => {
  const [tehsilNameEn, setTehsilNameEn] = useState("");
  const [tehsilNameMr, setTehsilNameMr] = useState("");
  const [district, setDistrict] = useState("");
  const [errors, setErrors] = useState({});
  const { t } = useLanguage();

  const isOnlyMarathi = (input) => /^[\u0900-\u097F\s.,'_-]+$/.test(input);

  // Close on ESC
  useEffect(() => {
    const handleEsc = (e) => e.key === "Escape" && onClose();
    if (show) document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [show, onClose]);

  // Close on backdrop click
  const handleBackdropClick = (e) => {
    if (e.target.classList.contains("custom-modal-backdrop")) {
      onClose();
    }
  };

  // Validate
  const validate = () => {
    const newErrors = {};

    if (!tehsilNameEn.trim()) {
      newErrors.tehsilNameEn = t("taluka.talukaReq", "Taluka Name Required.");
    }

    if (tehsilNameEn && isOnlyMarathi(tehsilNameEn)) {
      newErrors.tehsilNameEn = t(
        "taluka.talukaEnglishError",
        "Please use English language only."
      );
    }

    if (!tehsilNameMr.trim()) {
      newErrors.tehsilNameMr = t(
        "taluka.talukaReqMr",
        "Marathi Taluka Name Required."
      );
    }

    if (tehsilNameMr && !isOnlyMarathi(tehsilNameMr)) {
      newErrors.tehsilNameMr = t(
        "taluka.talukaMarathiError",
        "Please use Marathi language only."
      );
    }

    const isDuplicate = tehsilData.some(
      (item) =>
        item.tehsilNameEn?.trim() === tehsilNameEn.trim() ||
        item.tehsilNameMr?.trim() === tehsilNameMr.trim()
    );

    if (isDuplicate) {
      newErrors.tehsilNameEn = t(
        "taluka.talukaexists",
        "This Tehsil already exists"
      );
    }

    if (!district) {
      newErrors.district = t("taluka.selectDistrict", "Select District");
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();

    if (Object.keys(validationErrors).length) {
      setErrors(validationErrors);
      return;
    }

    onSave({
      tehsilNameEn: tehsilNameEn.trim(),
      tehsilNameMr: tehsilNameMr.trim(),
      district,
    });

    setTehsilNameEn("");
    setTehsilNameMr("");
    setDistrict("");
    setErrors({});
    onClose();
  };

  if (!show) return null;

  return (
    <div
      className="custom-modal-backdrop modal fade show"
      style={{ display: "block", background: "rgba(0,0,0,0.5)" }}
      onClick={handleBackdropClick}
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content shadow">
          {/* Header */}
          <div className="modal-header bg-primary bg-gradient text-white">
            <h5 className="modal-title">
              {t("taluka.talukaEnt", "Enter Taluka")}
            </h5>
            <button type="button" className="btn-close" onClick={onClose} />
          </div>

          {/* Body */}
          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              <div className="mb-3">
                <label className="form-label fw-semibold">
                  {t("taluka.talukaNameEn", "Tahasil Name (English)")}
                </label>
                <input
                  type="text"
                  className={`form-control form-control-sm ${
                    errors.tehsilNameEn ? "is-invalid" : ""
                  }`}
                  value={tehsilNameEn}
                  onChange={(e) => {
                    setTehsilNameEn(e.target.value);
                    if (isOnlyMarathi(e.target.value)) {
                      setErrors((prev) => ({
                        ...prev,
                        tehsilNameEn: t(
                          "taluka.talukaEnglishError",
                          "Please use English language only."
                        ),
                      }));
                    } else {
                      setErrors((prev) => ({ ...prev, tehsilNameEn: null }));
                    }
                  }}
                  placeholder="E.g. Junnar"
                />
                {errors.tehsilNameEn && (
                  <div className="invalid-feedback">{errors.tehsilNameEn}</div>
                )}
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">
                  {t("taluka.talukaNameMr", "Tahasil Name (Marathi)")}
                </label>
                <input
                  type="text"
                  className={`form-control form-control-sm ${
                    errors.tehsilNameMr ? "is-invalid" : ""
                  }`}
                  value={tehsilNameMr}
                  onChange={(e) => {
                    setTehsilNameMr(e.target.value);
                    if (!isOnlyMarathi(e.target.value)) {
                      setErrors((prev) => ({
                        ...prev,
                        tehsilNameMr: t(
                          "taluka.talukaMarathiError",
                          "Please use Marathi language only."
                        ),
                      }));
                    } else {
                      setErrors((prev) => ({ ...prev, tehsilNameMr: null }));
                    }
                  }}
                  placeholder="उदा. जुन्नर"
                />
                {errors.tehsilNameMr && (
                  <div className="invalid-feedback">{errors.tehsilNameMr}</div>
                )}
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">
                  {t("taluka.district", "District")}
                </label>
                <select
                  className={`form-select form-select-sm ${
                    errors.district ? "is-invalid" : ""
                  }`}
                  value={district}
                  onChange={(e) => {
                    setDistrict(e.target.value);
                    setErrors({ ...errors, district: "" });
                  }}
                >
                  <option value="">
                    {t("taluka.selectdistrict", "-- Select district --")}
                  </option>

                  {allDistricts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.districtNameEn} / {d.districtNameMr}
                    </option>
                  ))}
                </select>
                {errors.district && (
                  <div className="invalid-feedback">{errors.district}</div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onClose}
              >
                {t("taluka.cancel", "Cancel")}
              </button>
              <button type="submit" className="btn btn-success btn-sm">
                {t("taluka.save", "Save")}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default TehsilModal;
