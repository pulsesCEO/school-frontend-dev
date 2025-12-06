import React, { useState } from "react";
import Swal from "sweetalert2";
import { useLanguage } from "../services/LanguageContext";

const DistrictModal = ({
  show,
  onClose,
  onSave,
  allStates = [],
  districtData = [],
}) => {
  const [districtNameEn, setDistrictNameEn] = useState("");
  const [districtNameMr, setDistrictNameMr] = useState("");
  const [stateid, setStateid] = useState("");
  const [errors, setErrors] = useState({});

  const { t } = useLanguage();

  const isOnlyMarathi = (input) => /^[\u0900-\u097F\s.,'_-]+$/.test(input);

  const handleSubmit = async (e) => {
    e.preventDefault();
    let validationErrors = {};

    // English
    if (!districtNameEn.trim()) {
      validationErrors.districtNameEn = t(
        "district.namereq",
        "District name is required."
      );
    } else if (isOnlyMarathi(districtNameEn.trim())) {
      validationErrors.districtNameEn = t(
        "district.districtEnglishError",
        "Please use English language only."
      );
    }

    // Marathi
    if (!districtNameMr.trim()) {
      validationErrors.districtNameMr = t(
        "district.namereqmr",
        "Marathi name is required."
      );
    } else if (!isOnlyMarathi(districtNameMr.trim())) {
      validationErrors.districtNameMr = t(
        "district.districtMarathiError",
        "Please use Marathi language only."
      );
    }

    // State
    if (!stateid) {
      validationErrors.stateid = t(
        "district.stateselect",
        "It is necessary to select a state."
      );
    }

    // Duplicate check
    const isDuplicate = districtData.some(
      (item) =>
        item.districtNameEn?.trim() === districtNameEn.trim() ||
        item.districtNameMr?.trim() === districtNameMr.trim()
    );

    if (isDuplicate) {
      validationErrors.districtNameEn = t(
        "district.districtexists",
        "This district already exists"
      );
    }

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    onSave({
      districtNameEn: districtNameEn.trim(),
      districtNameMr: districtNameMr.trim(),
      stateid,
    });

    // Reset
    setDistrictNameEn("");
    setDistrictNameMr("");
    setStateid("");
    setErrors({});

    onClose();
  };

  if (!show) return null;

  return (
    <div
      className="modal fade show"
      style={{ display: "block", background: "rgba(0,0,0,0.5)" }}
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content shadow">
          {/* HEADER */}
          <div className="modal-header bg-primary bg-gradient text-white">
            <h5 className="modal-title">
              {t("district.districtEnt", "Enter the district")}
            </h5>
            <button
              className="btn-close btn-close-white"
              onClick={onClose}
            ></button>
          </div>

          {/* FORM */}
          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              {/* English Name */}
              <div className="mb-3">
                <label className="form-label fw-semibold">
                  {t("district.districtEnglish", "District Name (English)")}
                </label>
                <input
                  type="text"
                  className={`form-control form-control-sm ${
                    errors.districtNameEn ? "is-invalid" : ""
                  }`}
                  value={districtNameEn}
                  placeholder="E.g. Kolhapur"
                  onChange={(e) => {
                    setDistrictNameEn(e.target.value);
                    if (isOnlyMarathi(e.target.value)) {
                      setErrors((prev) => ({
                        ...prev,
                        districtNameEn: t(
                          "district.districtEnglishError",
                          "Please use English language only."
                        ),
                      }));
                    } else {
                      setErrors((prev) => ({ ...prev, districtNameMr: null }));
                    }
                  }}
                />
                {errors.districtNameEn && (
                  <div className="invalid-feedback">
                    {errors.districtNameEn}
                  </div>
                )}
              </div>

              {/* Marathi Name */}
              <div className="mb-3">
                <label className="form-label fw-semibold">
                  {t("district.districtMarathi", "District Name (Marathi)")}
                </label>
                <input
                  type="text"
                  className={`form-control form-control-sm ${
                    errors.districtNameMr ? "is-invalid" : ""
                  }`}
                  value={districtNameMr}
                  placeholder="उदा. कोल्हापूर"
                  onChange={(e) => {
                    const value = e.target.value;
                    setDistrictNameMr(value);

                    if (!isOnlyMarathi(value)) {
                      setErrors((prev) => ({
                        ...prev,
                        districtNameMr: t(
                          "district.districtMarathiError",
                          "Please use Marathi language only."
                        ),
                      }));
                    } else {
                      setErrors((prev) => ({ ...prev, districtNameMr: null }));
                    }
                  }}
                />
                {errors.districtNameMr && (
                  <div className="invalid-feedback">
                    {errors.districtNameMr}
                  </div>
                )}
              </div>

              {/* STATE SELECT */}
              <div className="mb-3">
                <label className="form-label fw-semibold">
                  {t("district.state", "State")}
                </label>
                <select
                  className={`form-select form-select-sm ${
                    errors.stateid ? "is-invalid" : ""
                  }`}
                  value={stateid}
                  onChange={(e) => setStateid(e.target.value)}
                >
                  <option value="">
                    {t("district.stateSelect", "Select state")}
                  </option>

                  {allStates.map((state) => (
                    <option key={state.id} value={state.id}>
                      {state.stateNameEn} / {state.stateNameMr}
                    </option>
                  ))}
                </select>
                {errors.stateid && (
                  <div className="invalid-feedback">{errors.stateid}</div>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary btn-sm" onClick={onClose}>
                {t("state.cancel", "Cancel")}
              </button>
              <button type="submit" className="btn btn-success btn-sm">
                {t("state.save", "Save")}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default DistrictModal;
