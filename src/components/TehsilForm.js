import React, { useEffect, useState } from "react";
import apiService from "../services/api.service";
import Next from "./Next";
import Swal from "sweetalert2";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import { useLanguage } from "../services/LanguageContext";

function TehsilForm() {
  const role = jwtDecode(sessionStorage.getItem("token"))?.role.toLowerCase();
  const [allDistricts, setAllDistricts] = useState([]);
  const [formData, setFormData] = useState({
    tehsilNameEn: "",
    tehsilNameMr: "",
    district: "",
  });

  const [tehsils, setTehsils] = useState([]);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [language, setLanguage] = useState("");
  const navigate = useNavigate();
  function isOnlyMarathi(input) {
    const marathiRegex = /^[\u0900-\u097F\s.,'_-]+$/;
    return marathiRegex.test(input);
  }
  const { t } = useLanguage();

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const [districtsResponse, tehsilsResponse] = await Promise.all([
          apiService.getdata("district/"),
          apiService.getdata("tehsil/"),
        ]);
        setAllDistricts(districtsResponse.data);
        setTehsils(tehsilsResponse.data);
        setLanguage(sessionStorage.getItem("userLanguage") || "en");
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  function handleChange(e) {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Clear error for the field being changed
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }

    // Check for duplicate tehsil name only if the field is tehsilName
    if (name === "tehsilNameEn" || name === "tehsilNameMr") {
      const trimmedValue = value.trim().toLowerCase();
      const isDuplicate = tehsils.some(
        (item) =>
          item.tehsilNameEn?.trim().toLowerCase() === trimmedValue ||
          item.tehsilNameMr?.trim().toLowerCase() === trimmedValue
      );

      if (isDuplicate) {
        setErrors((prev) => ({
          ...prev,
          tehsilNameEn: t("taluka.exists", "This taluka already exists."),
        }));
      }
      //   const currentLang = sessionStorage.getItem("language") || "en";
      //   if (!isOnlyMarathi(value)) {
      //     if (currentLang === "mr") {
      //       setErrors((prev) => ({
      //         ...prev,
      //         tehsilName:
      //           "कृपया केवळ मराठी भाषा वापरा. भाषा बदलण्यासाठी windows key + स्पेसबार दबा",
      //       }));
      //     } else {
      //       setErrors((prev) => ({
      //         ...prev,
      //         tehsilName: "",
      //       }));
      //     }
      //   }

      if (name === "tehsilNameEn") {
        if (isOnlyMarathi(value)) {
          setErrors((prev) => ({
            ...prev,
            tehsilNameEn: t(
              "taluka.talukaEnglishError",
              "Please use English language only. To change language, press windows key + spacebar."
            ),
          }));
        }
      }

      if (name === "tehsilNameMr") {
        if (!isOnlyMarathi(value)) {
          setErrors((prev) => ({
            ...prev,
            tehsilNameMr: t(
              "taluka.talukaMarathiError",
              "Please use Marathi language only. To change language, press windows key + spacebar."
            ),
          }));
        }
      }
    }
  }

  function validate() {
    const newErrors = {};
    // const trimmedTehsilName = formData.tehsilName.trim();

    if (!formData.tehsilNameEn.trim()) {
      newErrors.tehsilNameEn = t(
        "taluka.talukaReq",
        "Taluka name is required."
      );
    }
    if (
      formData.tehsilNameEn.trim() &&
      isOnlyMarathi(formData.tehsilNameEn.trim())
    ) {
      newErrors.tehsilNameEn = t(
        "taluka.talukaEnglishError",
        "Please use English language only. To change language, press windows key + spacebar."
      );
    }

    if (!formData.tehsilNameMr.trim()) {
      newErrors.tehsilNameMr = t(
        "taluka.talukaReqMr",
        "Marathi taluka name is required."
      );
    }

    if (
      formData.tehsilNameMr.trim() &&
      !isOnlyMarathi(formData.tehsilNameMr.trim())
    ) {
      newErrors.tehsilNameMr = t(
        "taluka.talukaMarathiError",
        "Please use Marathi language only. To change language, press windows key + spacebar."
      );
    }

    // else if (trimmedTehsilName.length < 2) {
    //   newErrors.tehsilName = t(
    //     "taluka.talukaletters",
    //     "Taluka name should be at least 2 letters long."
    //   );
    // }

    if (!formData.district) {
      newErrors.district = t("taluka.selectDistrict", "Select District");
    }

    const isDuplicate = tehsils.some(
      (item) =>
        item.tehsilNameEn?.trim().toLowerCase() ===
          formData.tehsilNameEn.trim().toLowerCase() ||
        item.tehsilNameMr?.trim().toLowerCase() ===
          formData.tehsilNameMr.trim().toLowerCase()
    );

    if (isDuplicate) {
      newErrors.tehsilNameEn = t(
        "taluka.exists",
        "This taluka already exists."
      );
    }

    return newErrors;
  }
  async function handleSubmit(e) {
    e.preventDefault();

    const trimmedFormData = {
      ...formData,
      tehsilNameEn: formData.tehsilNameEn.trim(),
      tehsilNameMr: formData.tehsilNameMr.trim(),
    };

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const result = await Swal.fire({
      title: t("taluka.saveTaluka", "Do you want to save the taluka?"),
      icon: "question",
      showCancelButton: true,
      showDenyButton: true,
      confirmButtonText: t("taluka.save", "Save"),
      denyButtonText: t("taluka.save&move", "Save & move on"),
      cancelButtonText: t("taluka.cancel", "Cancel"),
    });

    if (result.isConfirmed || result.isDenied) {
      try {
        setIsLoading(true);
        await apiService.postdata("tehsil/", trimmedFormData);

        const response1 = await apiService.getdata("tehsil/");
        setTehsils(response1.data);

        setSubmitted(true);
        setFormData({ tehsilNameEn: "", tehsilNameMr: "", district: "" });
        setTimeout(() => setSubmitted(false), 1500);
        await Swal.fire(
          t("taluka.sucess", "Success!, Taluka saved."),
          "success"
        );
        setErrors({});
        // Refresh state list
        const response = await apiService.getdata("district/");
        setAllDistricts(response.data);

        if (result.isDenied) {
          navigate(`/${role}/village`);
        }
      } catch (error) {
        console.error("Error:", error);
        Swal.fire(
          t("taluka.error", "Error!, there was a problem saving the data."),
          "error"
        );
      } finally {
        setIsLoading(false);
      }
    }
  }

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
                {t("taluka.talukaEnt", "Enter Taluka")}
              </h3>
            </div>

            <div className="card-body p-4">
              {errors.submit && (
                <div className="alert alert-danger">{errors.submit}</div>
              )}

              <form onSubmit={handleSubmit} className="fs-6">
                <div className="mb-3">
                  <label className="form-label fw-semibold">
                    {t("taluka.talukaNameEn", "Taluka Name (English)")}
                  </label>
                  <input
                    type="text"
                    name="tehsilNameEn"
                    className={`form-control form-control-sm ${
                      errors.tehsilNameEn ? "is-invalid" : ""
                    }`}
                    value={formData.tehsilNameEn}
                    onChange={handleChange}
                    placeholder="E.g. Junnar"
                  />
                  {errors.tehsilNameEn && (
                    <div className="invalid-feedback">
                      {errors.tehsilNameEn}
                    </div>
                  )}
                </div>

                <div className="mb-3">
                  <label className="form-label fw-semibold">
                    {t("taluka.talukaNameMr", "Taluka Name (Marathi)")}
                  </label>
                  <input
                    type="text"
                    name="tehsilNameMr"
                    className={`form-control form-control-sm ${
                      errors.tehsilNameMr ? "is-invalid" : ""
                    }`}
                    value={formData.tehsilNameMr}
                    onChange={handleChange}
                    placeholder="उदा. जुन्नर"
                  />
                  {errors.tehsilNameMr && (
                    <div className="invalid-feedback">
                      {errors.tehsilNameMr}
                    </div>
                  )}
                </div>

                <div className="mb-3">
                  <label htmlFor="district" className="form-label fw-semibold">
                    {t("taluka.district", "District")}
                  </label>
                  <select
                    name="district"
                    className={`form-select form-select-sm ${
                      errors.district ? "is-invalid" : ""
                    }`}
                    value={formData.district}
                    onChange={handleChange}
                    disabled={isLoading}
                  >
                    <option value="">
                      {t("taluka.selectdistrict", "-- Select district --")}
                    </option>
                    {allDistricts.map((d) => (
                      <option key={d.id} value={d.id}>
                        {language === "mr"
                          ? d?.districtNameEn
                          : d.districtNameMr}
                      </option>
                    ))}
                  </select>
                  {errors.district && (
                    <div className="invalid-feedback">{errors.district}</div>
                  )}
                </div>

                <button
                  type="submit"
                  className="btn btn-success btn-sm"
                  disabled={isLoading}
                >
                  {isLoading
                    ? t("taluka.process", "Processing...!")
                    : t("taluka.save", "Save")}
                </button>

                {submitted && !isLoading && (
                  <div className="mt-3 text-success">
                    {t(
                      "taluka.savesucess",
                      "The taluka was successfully saved."
                    )}
                  </div>
                )}
                {/* <Next classname={'btn px-4 py-1 btn-primary btn-sm float-end'} path={'/developer/village'} placeholder={'पुढे चला'}></Next> */}
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TehsilForm;
