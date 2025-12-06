import React, { useState } from "react";
import Swal from "sweetalert2";
import { useLanguage } from "../services/LanguageContext";

const StateModal = ({ show, onClose, onSave }) => {
  const [stateNameEn, setStateNameEn] = useState("");
  const [stateNameMr, setStateNameMr] = useState("");
  const [errors, setErrors] = useState({});

  const { t } = useLanguage();

  const isOnlyMarathi = (input) => /^[\u0900-\u097F\s.,'_-]+$/.test(input);

  const handleSubmit = async (e) => {
    e.preventDefault();
    let validationErrors = {};

    if (!stateNameEn.trim()) {
      validationErrors.stateNameEn = t(
        "state.staterequired",
        "English name is required."
      );
    }
    if (!stateNameMr.trim()) {
      validationErrors.stateNameMr = t(
        "state.staterequiredMr",
        "Marathi name is required."
      );
    }
    if (stateNameEn && isOnlyMarathi(stateNameEn)) {
      validationErrors.stateNameEn = t(
        "state.stateEnterOnlyEn",
        "Please type in only English"
      );
    }
    if (stateNameMr && !isOnlyMarathi(stateNameMr)) {
      validationErrors.stateNameMr = t(
        "state.stateEnterOnlyMr",
        "Please type in only Marathi."
      );
    }

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    onSave({
      stateNameEn: stateNameEn.trim(),
      stateNameMr: stateNameMr.trim(),
    });

    setStateNameEn("");
    setStateNameMr("");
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
          <div className="modal-header bg-primary bg-gradient text-white">
            <h5 className="modal-title">
              {t("state.stateEnter", "Enter State")}
            </h5>
            <button
              className="btn-close btn-close-white"
              onClick={onClose}
            ></button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              <div className="mb-3">
                <label className="form-label fw-semibold">
                  {t("state.stateEn", "State Name (English)")}
                </label>
                <input
                  type="text"
                  className={`form-control form-control-sm ${
                    errors.stateNameEn ? "is-invalid" : ""
                  }`}
                  value={stateNameEn}
                  placeholder="E.g. Maharashtra"
                  onChange={(e) => {
                    setStateNameEn(e.target.value);
                    if (isOnlyMarathi(e.target.value)) {
                      setErrors((prev) => ({
                        ...prev,
                        stateNameEn: t(
                          "state.stateEnterOnlyEn",
                          "Please type in only English."
                        ),
                      }));
                    } else {
                      setErrors((prev) => ({ ...prev, stateNameMr: null }));
                    }
                  }}
                />
                {errors.stateNameEn && (
                  <div className="invalid-feedback">{errors.stateNameEn}</div>
                )}
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">
                  {t("state.stateMr", "State Name (Marathi)")}
                </label>
                <input
                  type="text"
                  className={`form-control form-control-sm ${
                    errors.stateNameMr ? "is-invalid" : ""
                  }`}
                  value={stateNameMr}
                  placeholder="उदा. महाराष्ट्र"
                  onChange={(e) => {
                    const value = e.target.value;
                    setStateNameMr(value);

                    if (!isOnlyMarathi(value)) {
                      setErrors((prev) => ({
                        ...prev,
                        stateNameMr: t(
                          "state.stateEnterOnlyMr",
                          "Please type in only Marathi ."
                        ),
                      }));
                    } else {
                      setErrors((prev) => ({ ...prev, stateNameMr: null }));
                    }
                  }}
                />
                {errors.stateNameMr && (
                  <div className="invalid-feedback">{errors.stateNameMr}</div>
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

export default StateModal;
