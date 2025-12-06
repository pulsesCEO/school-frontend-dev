import React, { useEffect, useState } from "react";
import apiService from "../services/api.service";
import Next from "./Next";
import Swal from "sweetalert2";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import { useLanguage } from "../services/LanguageContext";

function DistrictForm() {
  const role = jwtDecode(sessionStorage.getItem("token"))?.role.toLowerCase();
  const [formData, setFormData] = useState({
    districtNameEn: "",
    districtNameMr: "",
    stateid: "",
  });

  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [allStates, setAllStates] = useState([]);
  const [districtData, setDistrictData] = useState([]);
  const [language, setLanguage] = useState("");
  const navigate = useNavigate();
  function isOnlyMarathi(input) {
    const marathiRegex = /^[\u0900-\u097F\s.,'_-]+$/;
    return marathiRegex.test(input);
  }

  useEffect(() => {
    apiService
      .getdata("state/")
      .then((response) => {
        setAllStates(response.data);
      })
      .catch((error) => {
        console.error("Error loading states:", error);
      });
    setLanguage(sessionStorage.getItem("userLanguage") || "en");
    apiService.getdata("district/").then((response) => {
      setDistrictData(response.data);
    });
  }, []);

  const { t } = useLanguage();

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: null,
      }));
    }
    const newError = {};
    const isDuplicate = districtData.some(
      (item) =>
        item.districtNameEn?.trim() === value.trim() ||
        item.districtNameMr?.trim() === value.trim()
    );
    if (isDuplicate) {
      newError.districtNameEn = t(
        "district.districtexists",
        "This district already exists."
      );
    }
    // const currentLang = sessionStorage.getItem("language") || "en";

    if (name === "districtNameEn") {
      if (isOnlyMarathi(value)) {
        newError.districtNameEn = t(
          "district.districtEnglishError",
          "Please use English language only. To change language, press windows key + spacebar."
        );
      }
    }

    if (name === "districtNameMr") {
      if (!isOnlyMarathi(value)) {
        newError.districtNameMr = t(
          "district.districtMarathiError",
          "Please use Marathi language only. To change language, press windows key + spacebar."
        );
      }
    }

    setErrors(newError);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationErrors = {};

    // Validate the district name
    if (!formData.districtNameEn.trim()) {
      validationErrors.districtNameEn = t(
        "district.namereq",
        "District name is required."
      );
    } else if (
      formData.districtNameEn.trim() &&
      isOnlyMarathi(formData.districtNameEn.trim())
    ) {
      validationErrors.districtNameEn = t(
        "district.districtEnglishError",
        "Please use English language only. To change language, press windows key + spacebar."
      );
    }

    if (!formData.districtNameMr.trim()) {
      validationErrors.districtNameMr = t(
        "district.namereqmr",
        "Marathi district name is required."
      );
    } else if (
      formData.districtNameMr.trim() &&
      !isOnlyMarathi(formData.districtNameMr.trim())
    ) {
      validationErrors.districtNameMr = t(
        "district.districtMarathiError",
        "Please use Marathi language only. To change language, press windows key + spacebar."
      );
    }

    // Validate the state selection
    if (!formData.stateid) {
      validationErrors.stateid = t(
        "district.stateselect",
        "It is necessary to select a state."
      );
    }

    // Check for duplicate district name
    const isDuplicate = districtData.some(
      (item) =>
        item.districtNameEn?.trim() === formData.districtNameEn.trim() ||
        item.districtNameMr?.trim() === formData.districtNameMr.trim()
    );

    if (isDuplicate) {
      validationErrors.districtNameEn = t(
        "district.exists",
        "This district already exists"
      );
    }

    // If there are any validation errors, set them and stop submission
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    // Proceed to submit the data if there are no errors

    const result = await Swal.fire({
      title: t("district.savedistrict", "Do you want to save the district?"),
      icon: "question",
      showCancelButton: true,
      showDenyButton: true,
      confirmButtonText: t("district.save", "Save"),
      denyButtonText: t("district.save&move", "Save & move on"),
      cancelButtonText: t("district.cancel", "Cancel"),
    });

    if (result.isConfirmed || result.isDenied) {
      try {
        await apiService.postdata("district/", formData);

        await Swal.fire(
          t("district.sucess", "Success!, the district was saved.")
        );
        setTimeout(() => setSubmitted(false), 1500);
        setSubmitted(true);
        setFormData({ districtNameEn: "", districtNameMr: "", stateid: "" });
        setErrors({});
        // Refresh state list
        const response = await apiService.getdata("state/");
        setAllStates(response.data);

        if (result.isDenied) {
          navigate(`/${role}/tehsil`);
        }
      } catch (error) {
        console.error("Error:", error);
        Swal.fire(
          t("district.error", "Error!, there was a problem saving the data.")
        );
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
                {t("district.districtEnt", "Enter the district")}
              </h3>
            </div>

            <div className="card-body p-4">
              <form onSubmit={handleSubmit} className="fs-6">
                <div className="mb-3">
                  <label className="form-label fw-semibold">
                    {t("district.districtEnglish", "District Name (English)")}
                  </label>
                  <input
                    type="text"
                    name="districtNameEn"
                    className={`form-control form-control-sm ${
                      errors.districtNameEn ? "is-invalid" : ""
                    }`}
                    value={formData.districtNameEn}
                    onChange={handleChange}
                    placeholder="E.g. Pune"
                  />
                  {errors.districtNameEn && (
                    <div className="invalid-feedback">
                      {errors.districtNameEn}
                    </div>
                  )}
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold">
                    {t("district.districtMarathi", "District Name (Marathi)")}
                  </label>
                  <input
                    type="text"
                    name="districtNameMr"
                    className={`form-control form-control-sm ${
                      errors.districtNameMr ? "is-invalid" : ""
                    }`}
                    value={formData.districtNameMr}
                    onChange={handleChange}
                    placeholder="उदा. पुणे"
                  />
                  {errors.districtNameMr && (
                    <div className="invalid-feedback">
                      {errors.districtNameMr}
                    </div>
                  )}
                </div>

                <div className="mb-3">
                  <label
                    htmlFor="stateid"
                    className="form-label fw-semibold small"
                  >
                    {t("district.state", "State")}
                  </label>
                  <select
                    className={`form-select form-select-sm ${
                      errors.stateid ? "is-invalid" : ""
                    }`}
                    name="stateid"
                    id="stateid"
                    value={formData.stateid}
                    onChange={handleChange}
                  >
                    <option value="">
                      {t("district.stateSelect", "Select state")}
                    </option>
                    {allStates.map((state) => (
                      <option key={state.id} value={state.id}>
                        {language === "mr"
                          ? state.stateNameMr || "N/A"
                          : state.stateNameEn || "N/A"}
                      </option>
                    ))}
                  </select>
                  {errors.stateid && (
                    <div className="invalid-feedback">{errors.stateid}</div>
                  )}
                </div>

                <button type="submit" className="btn btn-success btn-sm">
                  {t("district.save", "Save")}
                </button>
                {submitted && (
                  <div className="mt-3 text-success">
                    {t(
                      "district.savesucess",
                      "The district was successfully saved!"
                    )}
                  </div>
                )}
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default DistrictForm;
