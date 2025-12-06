import React, { useState, useEffect } from "react";
import Swal from "sweetalert2";
import { useLanguage } from "../services/LanguageContext";
import apiService from "../services/api.service";

const VillageOrCityModal = ({ show, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    villageNameEn: "",
    villageNameMr: "",
    tehsilid: "",
  });

  const [tehsils, setTehsils] = useState([]);
  const [villageList, setVillageList] = useState([]);
  const [errors, setErrors] = useState({});
  const { t } = useLanguage();

  const isOnlyMarathi = (input) => /^[\u0900-\u097F\s.,'_-]+$/.test(input);

  useEffect(() => {
    apiService.getdata("tehsil/").then((res) => setTehsils(res.data));
    apiService.getdata("village/").then((res) => setVillageList(res.data));
  }, []);

  // 📌 Input Change
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value.trimStart() }));
    setErrors((prev) => ({ ...prev, [name]: null }));

    // Duplicate check
    if (name === "villageNameEn" || name === "villageNameMr") {
      const trimmedLower = value.trim().toLowerCase();
      const duplicate = villageList.some(
        (v) =>
          v.villageNameEn?.toLowerCase() === trimmedLower ||
          v.villageNameMr?.toLowerCase() === trimmedLower
      );

      if (duplicate) {
        setErrors((prev) => ({
          ...prev,
          [name]: t("village.exists", "This village/city already exists."),
        }));
      }
    }

    // English must NOT be Marathi
    if (name === "villageNameEn" && isOnlyMarathi(value)) {
      setErrors((prev) => ({
        ...prev,
        villageNameEn: t(
          "village.villageEnglishError",
          "Please use English language only."
        ),
      }));
    }

    // Marathi must be Marathi only
    if (name === "villageNameMr" && !isOnlyMarathi(value)) {
      setErrors((prev) => ({
        ...prev,
        villageNameMr: t(
          "village.villageMarathiError",
          "Please use Marathi language only."
        ),
      }));
    }
  };

  // 📌 Submit
  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationErrors = {};

    if (!formData.villageNameEn)
      validationErrors.villageNameEn = t(
        "village.villageReq",
        "The name of the village/city is required."
      );

    if (isOnlyMarathi(formData.villageNameEn))
      validationErrors.villageNameEn = t(
        "village.villageEnglishError",
        "Please use English language only."
      );

    if (!formData.villageNameMr)
      validationErrors.villageNameMr = t(
        "village.villageReqMr",
        "Marathi name is required."
      );

    if (!isOnlyMarathi(formData.villageNameMr))
      validationErrors.villageNameMr = t(
        "village.villageMarathiError",
        "Please use Marathi language only."
      );

    const duplicate = villageList.some(
      (v) =>
        v.villageNameEn?.trim()?.toLowerCase() ===
          formData.villageNameEn?.trim()?.toLocaleLowerCase() ||
        v.villageNameMr?.trim() === formData.villageNameMr?.trim()
    );

    if (duplicate) {
      validationErrors.villageNameEn = t(
        "village.exists",
        "This village/city already exists."
      );
    }

    if (!formData.tehsilid)
      validationErrors.tehsilid = t("village.talukaSelect", "Select Taluka");

    if (Object.keys(validationErrors).length) {
      setErrors(validationErrors);
      return;
    }

    onSave(formData);

    setFormData({
      villageNameEn: "",
      villageNameMr: "",
      tehsilid: "",
    });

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
              {t("village.townEnt", "Enter Village/City")}
            </h5>
            <button
              className="btn-close btn-close-white"
              onClick={onClose}
            ></button>
          </div>

          {/* BODY */}
          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              {/* ENGLISH */}
              <div className="mb-3">
                <label className="fw-semibold">
                  {t("village.nameEn", "Village/City Name (English)")}
                </label>
                <input
                  type="text"
                  name="villageNameEn"
                  placeholder="E.g. Kolhapur"
                  className={`form-control form-control-sm ${
                    errors.villageNameEn ? "is-invalid" : ""
                  }`}
                  value={formData.villageNameEn}
                  onChange={handleChange}
                />
                {errors.villageNameEn && (
                  <div className="invalid-feedback">{errors.villageNameEn}</div>
                )}
              </div>

              {/* MARATHI */}
              <div className="mb-3">
                <label className="fw-semibold">
                  {t("village.nameMr", "Village/City Name (Marathi)")}
                </label>
                <input
                  type="text"
                  name="villageNameMr"
                  placeholder="उदा. कोल्हापूर"
                  className={`form-control form-control-sm ${
                    errors.villageNameMr ? "is-invalid" : ""
                  }`}
                  value={formData.villageNameMr}
                  onChange={handleChange}
                />
                {errors.villageNameMr && (
                  <div className="invalid-feedback">{errors.villageNameMr}</div>
                )}
              </div>

              {/* TEHSIL */}
              <div className="mb-3">
                <label className="fw-semibold">
                  {t("village.taluka", "Taluka")}
                </label>
                <select
                  name="tehsilid"
                  className={`form-select form-select-sm ${
                    errors.tehsilid ? "is-invalid" : ""
                  }`}
                  value={formData.tehsilid}
                  onChange={handleChange}
                >
                  <option value="">
                    {t("village.talukaSelect", "-- Select Taluka --")}
                  </option>

                  {tehsils.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.tehsilNameEn} /{t.tehsilNameMr}
                    </option>
                  ))}
                </select>

                {errors.tehsilid && (
                  <div className="invalid-feedback">{errors.tehsilid}</div>
                )}
              </div>
            </div>

            {/* FOOTER */}
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onClose}
              >
                {t("village.cancel", "Cancel")}
              </button>
              <button type="submit" className="btn btn-success btn-sm">
                {t("village.save", "Save")}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default VillageOrCityModal;
