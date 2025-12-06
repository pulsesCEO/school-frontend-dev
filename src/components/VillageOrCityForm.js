import React, { useEffect, useState } from "react";
import apiService from "../services/api.service";
import Next from "./Next";
import Swal from "sweetalert2";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import { useLanguage } from "../services/LanguageContext";

function VillageOrCityForm() {
  const role = jwtDecode(sessionStorage.getItem("token"))?.role.toLowerCase();
  const [formData, setFormData] = useState({
    villageNameEn: "",
    villageNameMr: "",
    tehsilid: "",
  });
  const [tehsils, setTehsil] = useState([]);
  const [village, setVillage] = useState([]);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [language, setLanguage] = useState("");
  const navigate = useNavigate();
  function isOnlyMarathi(input) {
    const marathiRegex = /^[\u0900-\u097F\s.,'_-]+$/;
    return marathiRegex.test(input);
  }

  useEffect(() => {
    apiService.getdata("tehsil/").then((response) => {
      setTehsil(response.data);
    });
    apiService.getdata("village/").then((response) => {
      setVillage(response.data);
    });
    setLanguage(sessionStorage.getItem("userLanguage") || "en");
  }, []);
  const { t } = useLanguage();

  function handleChange(e) {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));

    // गाव नाव duplicate आहे का ते तपासा
    if (name === "villageNameEn" || name === "villageNameMr") {
      const trimmedValue = value.trim().toLowerCase();
      const isDuplicate = village.some(
        (item) =>
          item.villageNameEn?.trim().toLowerCase() === trimmedValue ||
          item.villageNameMr?.trim().toLowerCase() === trimmedValue
      );

      if (isDuplicate) {
        setErrors((prev) => ({
          ...prev,
          villageNameEn: t(
            "village.exists",
            "This village/city already exists."
          ),
        }));
      }

      if (name === "villageNameEn") {
        if (isOnlyMarathi(value)) {
          setErrors((prev) => ({
            ...prev,
            villageNameEn: t(
              "village.villageEnglishError",
              "Please use English language only."
            ),
          }));
        }
      }

      if (name === "villageNameMr") {
        if (!isOnlyMarathi(value)) {
          setErrors((prev) => ({
            ...prev,
            villageNameMr: t(
              "village.villageMarathiError",
              "Please use Marathi language only."
            ),
          }));
        }
      }
    }
  }

  function validate() {
    const newErrors = {};
    if (!formData.villageNameEn.trim())
      newErrors.villageNameEn = t(
        "village.villageReq",
        "The name of the village/city is required."
      );

    if (
      formData.villageNameEn.trim() &&
      isOnlyMarathi(formData.villageNameEn.trim())
    )
      newErrors.villageNameEn = t(
        "village.villageEnglishError",
        "Please use English language only."
      );

    if (!formData.villageNameMr.trim())
      newErrors.villageNameMr = t(
        "village.villageReqMr",
        "village/city Marathi name is required."
      );

    if (
      formData.villageNameMr.trim() &&
      !isOnlyMarathi(formData.villageNameMr.trim())
    )
      newErrors.villageNameMr = t(
        "village.villageMarathiError",
        "Please use Marathi language only."
      );

    if (!formData.tehsilid)
      newErrors.tehsilid = t("village.talukaSelect", "Select Taluka.");

    if (formData.villageNameEn.trim()) {
      const isDuplicate = village.some(
        (item) =>
          (item?.villageNameEn?.trim() || "") === formData.villageNameEn.trim()
      );
      if (isDuplicate) {
        // setErrors((prev) => ({
        //     ...prev,
        //     villageName: "हे गाव/शहर आधीच अस्तित्वात आहे."
        // }));
        newErrors.villageName = t(
          "village.exists",
          "This village/city already exists."
        );
      }
    }
    return newErrors;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();

    const trimmedFormData = {
      ...formData,
      villageNameEn: formData.villageNameEn.trim(),
      villageNameMr: formData.villageNameMr.trim(),
    };

    const validationErrors = validate(trimmedFormData);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const result = await Swal.fire({
      title: t("village.saveVillage", "Do you want to save a village/city?"),
      icon: "question",
      showCancelButton: true,
      showDenyButton: true,
      confirmButtonText: t("village.save", "Save"),
      denyButtonText: t("village.save&move", " Save & move on"),
      cancelButtonText: t("village.cancel", "Cancel"),
    });

    if (result.isConfirmed || result.isDenied) {
      try {
        setIsLoading(true);

        apiService.postdata("village/", trimmedFormData);

        const response1 = await apiService.getdata("village/");
        setVillage(response1.data);

        setSubmitted(true);
        setTimeout(() => setSubmitted(false), 1500);
        await Swal.fire(
          t("village.sucess", "Success!, The village/city was saved."),
          "success"
        );
        setFormData({ villageNameEn: "", villageNameMr: "", tehsilid: "" });
        setErrors({});
        // Refresh state list
        const response = await apiService.getdata("tehsil/");
        setTehsil(response.data);

        if (result.isDenied) {
          navigate(`/${role}/state`);
        }
      } catch (error) {
        console.error("Error:", error);
        Swal.fire(
          t("village.error", "Error!, there was a problem saving the data."),
          "error"
        );
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <div className="container py-3">
      <div className="row justify-content-center">
        <div className="col-lg-6">
          <div className="card shadow-sm border-0 rounded-3">
            <div className="card-header bg-primary bg-gradient text-white p-3 text-center position-relative">
              <div className="position-absolute top-0 end-0 m-2">
                <Next
                  classname={"btn bg-danger text-white btn-sm"}
                  path={`/${role}/state`}
                  placeholder={"X"}
                ></Next>
              </div>
              <h3 className="mb-0 fw-bold fs-4 heading-font">
                {t("village.townEnt", "Enter town or city.")}
              </h3>
            </div>

            <div className="card-body p-4">
              {errors.submit && (
                <div className="alert alert-danger">{errors.submit}</div>
              )}

              <form onSubmit={handleSubmit} className="fs-6">
                <div className="mb-3">
                  <label className="form-label fw-semibold">
                    {t("village.nameEn", "Village/City Name (English)")}
                  </label>
                  <input
                    type="text"
                    name="villageNameEn"
                    className={`form-control form-control-sm ${
                      errors.villageNameEn ? "is-invalid" : ""
                    }`}
                    value={formData.villageNameEn}
                    onChange={handleChange}
                    placeholder="E.g. Kolhapur"
                    disabled={isLoading}
                  />
                  {errors.villageNameEn && (
                    <div className="invalid-feedback">
                      {errors.villageNameEn}
                    </div>
                  )}
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold">
                    {t("village.nameMr", "Village/City Name (Marathi)")}
                  </label>
                  <input
                    type="text"
                    name="villageNameMr"
                    className={`form-control form-control-sm ${
                      errors.villageNameMr ? "is-invalid" : ""
                    }`}
                    value={formData.villageNameMr}
                    onChange={handleChange}
                    placeholder="उदा. कोल्हापूर"
                    disabled={isLoading}
                  />
                  {errors.villageNameMr && (
                    <div className="invalid-feedback">
                      {errors.villageNameMr}
                    </div>
                  )}
                </div>

                <div className="mb-3">
                  <label htmlFor="tehsilid" className="form-label fw-semibold">
                    {t("village.taluka", "Taluka")}
                  </label>
                  <select
                    name="tehsilid"
                    className={`form-select form-select-sm ${
                      errors.tehsilid ? "is-invalid" : ""
                    }`}
                    value={formData.tehsilid}
                    onChange={handleChange}
                    disabled={isLoading}
                  >
                    <option value="">
                      {t("village.talukaSelect", "-- Select Taluka --")}
                    </option>
                    {tehsils.map((tehsil) => (
                      <option key={tehsil.id} value={tehsil.id}>
                        {language === "mr"
                          ? tehsil.tehsilNameMr
                          : tehsil.tehsilNameEn}
                      </option>
                    ))}
                  </select>
                  {errors.tehsilid && (
                    <div className="invalid-feedback">{errors.tehsilid}</div>
                  )}
                </div>

                <button
                  type="submit"
                  className="btn btn-success btn-sm"
                  disabled={isLoading}
                >
                  {isLoading
                    ? t("village.process", "Processing...")
                    : t("village.save", "Save")}
                </button>

                {submitted && !isLoading && (
                  <div className="mt-3 text-success">
                    {t(
                      "village.savesucess",
                      "Village/city successfully saved!"
                    )}
                  </div>
                )}
                {/* <Next classname={'btn px-4 py-1 btn-primary btn-sm float-end'} path={'/developer/state'} placeholder={'पुढे चला'}></Next> */}
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default VillageOrCityForm;
