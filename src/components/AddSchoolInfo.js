import React, { useEffect, useState, useCallback } from "react";
import apiService from "../services/api.service";
import { AiOutlineMobile } from "react-icons/ai"; // Unused, but kept if needed elsewhere
import {
  BiUpload,
  BiPhone,
  BiInfoCircle,
  BiGlobeAlt,
  BiMap,
  BiListUl,
  BiMobile,
  BiImageAdd,
  BiIdCard,
} from "react-icons/bi";
import "../styling/formstyle.css";
import { jwtDecode } from "jwt-decode";
import Swal from "sweetalert2";
import Next from "./Next";
import { useLanguage } from "../services/LanguageContext";

// --- Helper Function to check if form data is complete ---
// Customize this based on which fields *absolutely* must be filled
// to consider the profile complete and hide the form.
const isSchoolDataComplete = (data) => {
  if (!data) return false;
  return ![
    data.schoolSlogan,
    data.state, // Check the object itself, not just the name
    data.district,
    data.tehsil,
    data.village,
    data.pinCode, // Check the correct property name from API
    data.medium,
    data.headMasterMobileNo,
    data.board,
    data.boardDivision,
    data.boardIndexNo,
    data.schoolApprovalNo,
    // data.logo // Logo might be optional for completion? Decide this.
    // If logo *must* exist to hide the form, uncomment the line above.
  ].some((value) => value === null || value === undefined || value === ""); // Check for null, undefined, or empty string
};

function AddSchoolInfo() {
  const { t } = useLanguage();
  // --- State Declarations ---
  const [udiseNo, setUdiseNo] = useState(null);
  const [schoolData, setSchoolData] = useState(null); // Store the fetched school data object
  const [isShowsForm, setIsShowsForm] = useState(true); // Default to showing form until data is checked
  const [isLoading, setIsLoading] = useState(true); // Loading state
  const [errorFetching, setErrorFetching] = useState(null); // Error state

  const [states, setStates] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [tehsils, setTehsils] = useState([]);
  const [villages, setVillages] = useState([]);

  const [filterdistrict, setFilterDistrict] = useState([]);
  const [filteredTehsils, setFilteredTehsils] = useState([]);
  const [filteredVillages, setFilteredVillages] = useState([]);

  const language = sessionStorage.getItem("userLanguage");

  const [formData, setFormData] = useState({
    schoolName: "",
    schoolSlogan: "",
    sansthaName: "",
    state: "", // Store IDs for selects
    district: "",
    tehsil: "",
    village: "",
    pincode: "", // Keep as pincode for form, map to pinCode on submit
    medium: "",
    headMasterMobileNo: "",
    board: "",
    boardDivision: "",
    boardIndexNo: "",
    schoolApprovalNo: "",
    logo: null, // Store the File object
    password: "",
  });
  const [errors, setErrors] = useState({});

  // --- Decode Token ---
  useEffect(() => {
    try {
      const token = sessionStorage.getItem("token");
      if (token) {
        const decoded = jwtDecode(token);
        setUdiseNo(decoded?.udiseNo);
      } else {
        setErrorFetching("Token not found in session storage.");
        setIsLoading(false);
      }
    } catch (error) {
      console.error("Error decoding token:", error);
      setErrorFetching("Invalid token.");
      setIsLoading(false);
    }
  }, []);

  // --- Fetch Initial School Data and Dropdown Data ---
  useEffect(() => {
    if (!udiseNo) return; // Don't fetch if udiseNo is not yet set

    setIsLoading(true);
    setErrorFetching(null);

    const fetchSchoolData = apiService.getbyid("school/", udiseNo);
    const fetchStates = apiService.getdata("state/");
    const fetchDistricts = apiService.getdata("district/");
    const fetchTehsils = apiService.getdata("tehsil/");
    const fetchVillages = apiService.getdata("village/");

    Promise.all([
      fetchSchoolData,
      fetchStates,
      fetchDistricts,
      fetchTehsils,
      fetchVillages,
    ])
      .then(
        ([
          schoolResponse,
          statesResponse,
          districtsResponse,
          tehsilsResponse,
          villagesResponse,
        ]) => {
          const fetchedSchoolData = schoolResponse.data;
          setSchoolData(fetchedSchoolData); // Store raw fetched data

          // Set dropdown options
          setStates(statesResponse.data);
          setDistricts(districtsResponse.data);
          setTehsils(tehsilsResponse.data);
          setVillages(villagesResponse.data);

          // Decide whether to show the form
          const isComplete = isSchoolDataComplete(fetchedSchoolData);
          setIsShowsForm(!isComplete);

          // Populate formData with existing data IF the form is shown or for initial values
          // Use || '' to avoid null/undefined values in controlled inputs
          setFormData((prev) => ({
            ...prev, // Keep existing state (like logo if user selected one before fetch finished)
            schoolName: fetchedSchoolData?.schoolName || "",
            schoolSlogan: fetchedSchoolData?.schoolSlogan || "",
            sansthaName: fetchedSchoolData?.sansthaName || "",
            state: fetchedSchoolData?.state?.id || "", // Use ID for select
            district: fetchedSchoolData?.district?.id || "",
            tehsil: fetchedSchoolData?.tehsil?.id || "",
            village: fetchedSchoolData?.village?.id || "",
            pincode: fetchedSchoolData?.pinCode || "", // Use pinCode from API
            medium: fetchedSchoolData?.medium || "",
            headMasterMobileNo: fetchedSchoolData?.headMasterMobileNo || "",
            board: fetchedSchoolData?.board || "",
            boardDivision: fetchedSchoolData?.boardDivision || "",
            boardIndexNo: fetchedSchoolData?.boardIndexNo || "",
            schoolApprovalNo: fetchedSchoolData?.schoolApprovalNo || "",
            headMasterPassword: fetchedSchoolData.headMasterPassword || "",
            // Don't reset logo here if already selected by user
          }));

          // Trigger initial filtering if data exists
          if (fetchedSchoolData?.state?.id) {
            const filteredD = districtsResponse.data.filter(
              (d) => d.state.id === fetchedSchoolData.state.id
            );
            setFilterDistrict(filteredD);
          }
          if (fetchedSchoolData?.district?.id) {
            const filteredT = tehsilsResponse.data.filter(
              (t) => t.district.id === fetchedSchoolData.district.id
            );
            setFilteredTehsils(filteredT);
          }
          if (fetchedSchoolData?.tehsil?.id) {
            const filteredV = villagesResponse.data.filter(
              (v) => v.tehsil.id === fetchedSchoolData.tehsil.id
            );
            setFilteredVillages(filteredV);
          }
        }
      )
      .catch((err) => {
        console.error("Error fetching initial data:", err);
        setErrorFetching("Failed to load school or location data.");
        // Decide how to handle: show form anyway? Show error message?
        // setIsShowsForm(true); // Maybe force form show on error?
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [udiseNo]); // Re-run only if udiseNo changes

  // --- Handle Cascading Dropdowns ---
  useEffect(() => {
    if (formData.state) {
      const filtered = districts.filter(
        (d) => d.state.id === parseInt(formData.state)
      );
      setFilterDistrict(filtered);
      // Reset lower dropdowns if state changes
      if (formData.district)
        setFormData((prev) => ({
          ...prev,
          district: "",
          tehsil: "",
          village: "",
        }));
      setFilteredTehsils([]);
      setFilteredVillages([]);
    } else {
      setFilterDistrict([]);
    }
  }, [formData.state, districts]); // Removed formData.district dependency here

  useEffect(() => {
    if (formData.district) {
      const filtered = tehsils.filter(
        (t) => t.district.id === parseInt(formData.district)
      );
      setFilteredTehsils(filtered);
      // Reset lower dropdowns if district changes
      if (formData.tehsil)
        setFormData((prev) => ({ ...prev, tehsil: "", village: "" }));
      setFilteredVillages([]);
    } else {
      setFilteredTehsils([]);
    }
  }, [formData.district, tehsils]); // Removed formData.tehsil dependency here

  useEffect(() => {
    if (formData.tehsil) {
      const filtered = villages.filter(
        (v) => v.tehsil.id === parseInt(formData.tehsil)
      );
      setFilteredVillages(filtered);
      // Reset lower dropdowns if tehsil changes
      if (formData.village) setFormData((prev) => ({ ...prev, village: "" }));
    } else {
      setFilteredVillages([]);
    }
  }, [formData.tehsil, villages]); // Removed formData.village dependency here

  function isOnlyMarathi(input) {
    const marathiRegex = /^[\u0900-\u097F\s.,-]+$/;
    return marathiRegex.test(input);
  }
  // --- Handle Form Input Change ---
  const handleChange = useCallback(
    (e) => {
      const { id, value, type, files } = e.target;
      let newValue = value;
      let fieldErrors = { ...errors };

      // Clear the specific field error when user starts typing/changing
      if (fieldErrors[id]) {
        delete fieldErrors[id];
      }

      // --- Input Specific Validation/Formatting ---
      if (id === "headMasterMobileNo") {
        const numericValue = value.replace(/[^0-9]/g, "");
        newValue = numericValue.slice(0, 10); // Limit to 10 digits

        // Add validation message immediately if invalid pattern starts
        if (newValue.length > 0 && !/^[6-9]/.test(newValue)) {
          fieldErrors.headMasterMobileNo = t(
            "school.mobile",
            "Mobile number should start with 6, 7, 8 or 9"
          );
        } else if (newValue.length > 0 && newValue.length < 10) {
          fieldErrors.headMasterMobileNo = t(
            "school.limit",
            "Mobile number should be 10 digits"
          );
        }
        // The final validation happens in validateForm
      } else if (id === "pincode") {
        const numericValue = value.replace(/[^0-9]/g, "");
        newValue = numericValue.slice(0, 6); // Limit to 6 digits

        if (newValue.length > 0 && newValue.length < 6) {
          fieldErrors.pincode = t(
            "school.pincode",
            "The pincode should be 6 digits."
          );
        }
      }
      const currentLang = sessionStorage.getItem("language") || "en";

      // Helper function to show Marathi-only error
      function getMarathiError() {
        const currentLang = sessionStorage.getItem("language") || "en";

        return currentLang === "mr"
          ? "कृपया केवळ मराठी भाषा वापरा. भाषा बदलण्यासाठी Windows key + स्पेसबार दाबा"
          : " ";
      }

      // Validation fields that must be only Marathi
      const marathiOnlyFields = [
        "schoolSlogan",
        "medium",
        "board",
        "boardDivision",
      ];

      if (marathiOnlyFields.includes(id)) {
        if (!isOnlyMarathi(value)) {
          fieldErrors[id] = getMarathiError();
        }
      }

      setErrors(fieldErrors); // Update errors immediately for feedback

      if (type === "file") {
        setFormData((prev) => ({ ...prev, [id]: files[0] }));
      } else {
        setFormData((prev) => ({ ...prev, [id]: newValue }));
      }
    },
    [errors]
  ); // Include errors in dependency array for clearing logic

  // --- Validate Form ---
  const validateForm = () => {
    const newErrors = {};
    const data = formData; // Use current formData state

    // Basic Information
    if (!data.schoolSlogan?.trim())
      newErrors.schoolSlogan = t(
        "school.announcement",
        "School announcement must be entered."
      );
    if (!data.medium?.trim())
      newErrors.medium = t("school.medium", "The medium must be entered.");

    // Location Information
    if (!data.state)
      newErrors.state = t("school.state", "State must be selected");
    if (!data.district)
      newErrors.district = t("school.district", "District must be selected");
    if (!data.tehsil)
      newErrors.tehsil = t("school.taluka", "Taluka must be selected");
    if (!data.village)
      newErrors.village = t("school.village", "Village must be selected");
    if (!data.pincode) {
      newErrors.pincode = t("school.pinEntMust", "Pincode must be entered.");
    } else if (data.pincode.length !== 6) {
      newErrors.pincode = t(
        "school.pincode",
        "The pincode should be 6 digits."
      );
    }

    // Board Information
    if (!data.board?.trim())
      newErrors.board = t("school.boardEntReq", "Board entry required");
    if (!data.boardDivision?.trim())
      newErrors.boardDivision = t(
        "school.boardSec",
        "Board section must be entered."
      );
    if (!data.boardIndexNo?.trim())
      newErrors.boardIndexNo = t(
        "school.boardIndex1",
        "Board index number must be entered."
      );
    if (!data.schoolApprovalNo?.trim())
      newErrors.schoolApprovalNo = t(
        "school.schoolAccred",
        "School accreditation number must be entered."
      );

    // Contact Information
    if (!data.headMasterMobileNo) {
      newErrors.headMasterMobileNo = t(
        "school.principalNo",
        "It is necessary to enter the principal's mobile number."
      );
    } else if (data.headMasterMobileNo.length !== 10) {
      newErrors.headMasterMobileNo = t(
        "school.mobile1",
        "Mobile number should be 10 digits."
      );
    } else if (!/^[6-9]/.test(data.headMasterMobileNo)) {
      newErrors.headMasterMobileNo = t(
        "school.mobile",
        "Mobile number should start with 6, 7, 8 or 9"
      );
    }

    // Logo (Optional? Decide if validation is needed)
    // if (!data.logo && !schoolData?.logo) { // Example: Required if no logo exists yet
    //   newErrors.logo = 'शाळेचे लोगो अपलोड करणे आवश्यक आहे';
    // }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // --- Handle Form Submission ---
  const handleSubmit = (e) => {
    e.preventDefault();

    if (validateForm()) {
      setIsLoading(true); // Show loading indicator during submission
      const submissionData = new FormData(); // Use FormData for file upload

      const schoolDto = {
        udiseNo: udiseNo,
        schoolName: formData.schoolName, // Include read-only fields if backend expects them
        schoolSlogan: formData.schoolSlogan,
        sansthaName: formData.sansthaName, // Include read-only fields if backend expects them
        medium: formData.medium,
        state: formData.state, // Send object if backend expects it
        district: formData.district,
        tehsil: formData.tehsil,
        village: formData.village,
        pinCode: formData.pincode, // Map form 'pincode' to 'pinCode' for DTO
        board: formData.board,
        boardDivision: formData.boardDivision,
        boardIndexNo: formData.boardIndexNo,
        schoolApprovalNo: formData.schoolApprovalNo,
        headMasterMobileNo: formData.headMasterMobileNo,
        headMasterPassword: formData.password,
      };
      // Append the JSON string of schoolDto
      submissionData.append("schoolDto", JSON.stringify(schoolDto));

      // Append the file *only* if a new one was selected
      if (formData.logo instanceof File) {
        submissionData.append("logo", formData.logo);
      }

      console.log(formData);

      apiService
        .put(`school/${udiseNo}`, submissionData)
        .then((response) => {
          // alert('School info saved successfully!');
          setSchoolData(response.data);
          setIsShowsForm(true);
          const isComplete = isSchoolDataComplete(response.data);
          setIsShowsForm(!isComplete);
          Swal.fire({
            title: t(
              "schoolInfo.successMsg",
              "School Information Updated Successfully"
            ),
            icon: "success",
            draggable: true,
          });
        })
        .catch((err) => {
          console.error("Error submitting form:", err);
          // Display more specific error if possible (e.g., from err.response.data)
          alert("Error saving school info. Please check console for details.");
        })
        .finally(() => {
          setIsLoading(false); // Hide loading indicator
        });
    } else {
      console.log("Validation Errors:", errors);
      alert(t("school.form", "Please check the form for errors."));
      // Please check errors in the form.
    }
  };

  // --- Render Logic ---
  if (isLoading && !schoolData) {
    // Show loading only on initial load
    return (
      <div className="container py-5 text-center">
        <h4>
          <i className="bi bi-hourglass-split me-2"></i>
          {t("schoolInfo.loading", "Loading School Information...")}
        </h4>
      </div>
    );
  }

  if (errorFetching) {
    return (
      <div className="container py-5 text-center text-danger">
        <h4>
          <i className="bi bi-exclamation-triangle me-2"></i>Error:{" "}
          {errorFetching}
        </h4>
      </div>
    );
  }

  return (
    <>
      {/* Conditional Rendering based on isShowsForm */}
      {isShowsForm ? (
        // --- FORM VIEW ---
        <div className="container py-3">
          <div className="container py-3">
            <div className="row justify-content-center">
              <div className="col-lg-11">
                {/* Main Card */}
                <div className="card shadow-sm border-0 rounded-3 overflow-hidden">
                  {/* Header */}
                  <div className="card-header bg-primary bg-gradient text-white p-3">
                    <div className="d-flex justify-content-center align-items-center">
                      <i className="bi bi-building fs-4 me-2"></i>
                      <h3 className="mb-0 text-center fw-bold fs-3 heading-font">
                        {t("schoolInfo.title", "School Information")}
                      </h3>
                    </div>
                    {udiseNo && (
                      <p className="text-center mb-0 small text-white-50 fs-5">
                        UDISE: {udiseNo}
                      </p>
                    )}
                  </div>

                  {/* Form Body */}
                  <div className="card-body p-3">
                    <form onSubmit={handleSubmit} className="fs-5">
                      {/* Basic Information Section */}
                      <div className="card mb-3 border-0 bg-light">
                        <div className="card-body p-3">
                          <h5 className="card-title border-bottom pb-2 mb-3 fs-5 fw-bold">
                            <BiInfoCircle />{" "}
                            {t("schoolInfo.basicInfo", "Basic information")}
                          </h5>
                          <div className="row g-2">
                            <div className="col-md-6 mb-2">
                              <label
                                htmlFor="schoolName"
                                className="form-label fw-semibold small"
                              >
                                {t("schoolInfo.name", " School name...")}
                              </label>
                              <input
                                type="text"
                                className="form-control form-control-sm bg-white bg-opacity-50"
                                id="schoolName"
                                value={formData.schoolName} // Use formData
                                // onChange={handleChange} // Keep if you allow editing
                                readOnly // Usually read-only
                              />
                            </div>
                            <div className="col-md-6 mb-2">
                              <label
                                htmlFor="schoolSlogan"
                                className="form-label fw-semibold small"
                              >
                                {t(
                                  "school.announcement1",
                                  "School announcement"
                                )}
                              </label>
                              <input
                                type="text"
                                className={`form-control form-control-sm ${
                                  errors.schoolSlogan ? "is-invalid" : ""
                                }`}
                                id="schoolSlogan"
                                value={formData.schoolSlogan} // Use formData
                                onChange={handleChange} // Use handleChange
                                placeholder={t(
                                  "school.announcement",
                                  "School announcement must be entered."
                                )}
                              />
                              {errors.schoolSlogan && (
                                <div className="invalid-feedback">
                                  {errors.schoolSlogan}
                                </div>
                              )}
                            </div>
                            <div className="col-md-6 mb-2">
                              <label
                                htmlFor="sansthaName"
                                className="form-label fw-semibold small"
                              >
                                {t(
                                  "schoolInfo.organizationName",
                                  "Name of the organization"
                                )}
                              </label>
                              <input
                                type="text"
                                className="form-control form-control-sm bg-white bg-opacity-50"
                                id="sansthaName"
                                value={formData.sansthaName} // Use formData
                                // onChange={handleChange} // Keep if you allow editing
                                readOnly // Usually read-only
                              />
                            </div>
                            <div className="col-md-6 mb-2">
                              <label
                                htmlFor="medium"
                                className="form-label fw-semibold small"
                              >
                                {t("schoolInfo.medium", "Medium")}
                              </label>
                              <input
                                type="text"
                                className={`form-control form-control-sm ${
                                  errors.medium ? "is-invalid" : ""
                                }`}
                                id="medium"
                                value={formData.medium} // Use formData
                                onChange={handleChange} // Use handleChange
                                placeholder={t(
                                  "school.medium",
                                  "The medium must be entered."
                                )}
                              />
                              {errors.medium && (
                                <div className="invalid-feedback">
                                  {errors.medium}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Location Information Section */}
                      <div className="card mb-3 border-0 bg-light">
                        <div className="card-body p-3">
                          <h5 className="card-title border-bottom pb-2 mb-3 fs-5 fw-bold">
                            <BiMap />{" "}
                            {t("schoolInfo.location", "Location information")}
                          </h5>
                          <div className="row g-2">
                            <div className="col-md-6 mb-2">
                              <label
                                htmlFor="state"
                                className="form-label fw-semibold small"
                              >
                                {t("schoolInfo.state", "State")}
                              </label>
                              <select
                                className={`form-select form-select-sm ${
                                  errors.state ? "is-invalid" : ""
                                }`}
                                id="state"
                                value={formData.state} // Use formData.state (ID)
                                onChange={handleChange}
                              >
                                <option value="">
                                  {" "}
                                  --{t("school.state1", "Select state")}--
                                </option>
                                {states.map((state) => (
                                  <option key={state.id} value={state.id}>
                                    {language === "mr"
                                      ? state.stateNameMr
                                      : state.stateNameEn}
                                  </option>
                                ))}
                              </select>
                              {errors.state && (
                                <div className="invalid-feedback">
                                  {errors.state}
                                </div>
                              )}
                            </div>
                            <div className="col-md-6 mb-2">
                              <label
                                htmlFor="district"
                                className="form-label fw-semibold small"
                              >
                                {t("schoolInfo.district", "District")}
                              </label>
                              <select
                                className={`form-select form-select-sm ${
                                  errors.district ? "is-invalid" : ""
                                }`}
                                id="district"
                                value={formData.district} // Use formData.district (ID)
                                onChange={handleChange}
                                disabled={
                                  !formData.state || filterdistrict.length === 0
                                } // Disable if no state or no filtered districts
                              >
                                <option value="">
                                  --{t("school.district1", "Select District")}--
                                </option>
                                {filterdistrict.map((district) => (
                                  <option key={district.id} value={district.id}>
                                    {language === "mr"
                                      ? district.districtNameMr
                                      : district.districtNameEn}
                                  </option>
                                ))}
                              </select>
                              {errors.district && (
                                <div className="invalid-feedback">
                                  {errors.district}
                                </div>
                              )}
                            </div>
                            <div className="col-md-6 mb-2">
                              <label
                                htmlFor="tehsil"
                                className="form-label fw-semibold small"
                              >
                                {t("schoolInfo.taluka", "Taluka")}
                              </label>
                              <select
                                className={`form-select form-select-sm ${
                                  errors.tehsil ? "is-invalid" : ""
                                }`}
                                id="tehsil"
                                value={formData.tehsil} // Use formData.tehsil (ID)
                                onChange={handleChange}
                                disabled={
                                  !formData.district ||
                                  filteredTehsils.length === 0
                                } // Disable if no district or no filtered tehsils
                              >
                                <option value="">
                                  --{t("school.taluka1", "Select Taluka")}--
                                </option>
                                {filteredTehsils.map((tehsil) => (
                                  <option key={tehsil.id} value={tehsil.id}>
                                    {language === "mr"
                                      ? tehsil.tehsilNameMr
                                      : tehsil.tehsilNameEn}
                                  </option>
                                ))}
                              </select>
                              {errors.tehsil && (
                                <div className="invalid-feedback">
                                  {errors.tehsil}
                                </div>
                              )}
                            </div>
                            <div className="col-md-6 mb-2">
                              <label
                                htmlFor="village"
                                className="form-label fw-semibold small"
                              >
                                {t("schoolInfo.village", "Village")}
                              </label>
                              <select
                                className={`form-select form-select-sm ${
                                  errors.village ? "is-invalid" : ""
                                }`}
                                id="village"
                                value={formData.village} // Use formData.village (ID)
                                onChange={handleChange}
                                disabled={
                                  !formData.tehsil ||
                                  filteredVillages.length === 0
                                } // Disable if no tehsil or no filtered villages
                              >
                                <option value="">
                                  --{t("school.village1", "Select Village")}--
                                </option>
                                {filteredVillages.map((village) => (
                                  <option key={village.id} value={village.id}>
                                    {language === "mr"
                                      ? village.villageNameMr
                                      : village.villageNameEn}
                                  </option>
                                ))}
                              </select>
                              {errors.village && (
                                <div className="invalid-feedback">
                                  {errors.village}
                                </div>
                              )}
                            </div>
                            <div className="col-md-6 mb-2">
                              <label
                                htmlFor="pincode"
                                className="form-label fw-semibold small"
                              >
                                {t("schoolInfo.pincode", "Pincode")}
                              </label>
                              <input
                                type="text" // Keep text to allow formatting/maxLength
                                inputMode="numeric" // Hint for mobile keyboards
                                className={`form-control form-control-sm ${
                                  errors.pincode ? "is-invalid" : ""
                                }`}
                                id="pincode"
                                value={formData.pincode} // Use formData
                                onChange={handleChange} // Use handleChange
                                placeholder={t(
                                  "school.pinEnt",
                                  "Enter the pincode"
                                )}
                                maxLength={6}
                              />
                              {errors.pincode && (
                                <div className="invalid-feedback">
                                  {errors.pincode}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Board Information Section */}
                      <div className="card mb-3 border-0 bg-light">
                        <div className="card-body p-3">
                          <h5 className="card-title border-bottom pb-2 mb-3 fs-5 fw-bold">
                            <BiListUl />{" "}
                            {t(
                              "schoolInfo.boardInfo",
                              "Board and accreditation information"
                            )}
                          </h5>
                          <div className="row g-2">
                            <div className="col-md-6 mb-2">
                              <label
                                htmlFor="board"
                                className="form-label fw-semibold small"
                              >
                                {t("schoolInfo.board", "Board")}
                              </label>
                              <input
                                type="text"
                                className={`form-control form-control-sm ${
                                  errors.board ? "is-invalid" : ""
                                }`}
                                id="board"
                                value={formData.board} // Use formData
                                onChange={handleChange} // Use handleChange
                                placeholder={t(
                                  "school.boardEnt",
                                  "Enter the board"
                                )}
                              />
                              {errors.board && (
                                <div className="invalid-feedback">
                                  {errors.board}
                                </div>
                              )}
                            </div>
                            <div className="col-md-6 mb-2">
                              <label
                                htmlFor="boardDivision"
                                className="form-label fw-semibold small"
                              >
                                {t(
                                  "schoolInfo.boardDivision",
                                  "Board Division"
                                )}
                              </label>
                              <input
                                type="text"
                                className={`form-control form-control-sm ${
                                  errors.boardDivision ? "is-invalid" : ""
                                }`}
                                id="boardDivision"
                                value={formData.boardDivision} // Use formData
                                onChange={handleChange} // Use handleChange
                                placeholder={t(
                                  "school.boardEntsec",
                                  "Enter the board section."
                                )}
                              />
                              {errors.boardDivision && (
                                <div className="invalid-feedback">
                                  {errors.boardDivision}
                                </div>
                              )}
                            </div>
                            <div className="col-md-6 mb-2">
                              <label
                                htmlFor="boardIndexNo"
                                className="form-label fw-semibold small"
                              >
                                {t("schoolInfo.boardIndex", "Board Index No")}
                              </label>
                              <input
                                type="text"
                                className={`form-control form-control-sm ${
                                  errors.boardIndexNo ? "is-invalid" : ""
                                }`}
                                id="boardIndexNo"
                                value={formData.boardIndexNo} // Use formData
                                onChange={handleChange} // Use handleChange
                                placeholder={t(
                                  "school.boardIndex",
                                  "Enter Board Index No"
                                )}
                              />
                              {errors.boardIndexNo && (
                                <div className="invalid-feedback">
                                  {errors.boardIndexNo}
                                </div>
                              )}
                            </div>
                            <div className="col-md-6 mb-2">
                              <label
                                htmlFor="schoolApprovalNo"
                                className="form-label fw-semibold small"
                              >
                                {t(
                                  "schoolInfo.schoolApprovalNo",
                                  "School Approval No"
                                )}
                              </label>
                              <input
                                type="text"
                                className={`form-control form-control-sm ${
                                  errors.schoolApprovalNo ? "is-invalid" : ""
                                }`}
                                id="schoolApprovalNo"
                                value={formData.schoolApprovalNo} // Use formData
                                onChange={handleChange} // Use handleChange
                                placeholder={t(
                                  "school.schoolno",
                                  "Enter the school's accreditation number."
                                )}
                              />
                              {errors.schoolApprovalNo && (
                                <div className="invalid-feedback">
                                  {errors.schoolApprovalNo}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Contact Information Section */}
                      <div className="card mb-3 border-0 bg-light">
                        <div className="card-body p-3">
                          <h5 className="card-title border-bottom pb-2 mb-3 fs-5 fw-bold">
                            <BiMobile />{" "}
                            {t("schoolInfo.contactInfo", "contact information")}
                          </h5>
                          <div className="row g-2">
                            <div className="col-md-6 mb-2">
                              <label
                                htmlFor="headMasterMobileNo"
                                className="form-label fw-semibold small"
                              >
                                {t(
                                  "schoolInfo.principlemobile",
                                  "Principals mobile number"
                                )}
                              </label>
                              <div className="input-group input-group-sm">
                                <span className="input-group-text bg-primary text-white">
                                  <BiPhone />
                                </span>
                                <input
                                  type="text" // Keep text for formatting/maxLength
                                  inputMode="tel" // Hint for mobile keyboards
                                  className={`form-control form-control-sm ${
                                    errors.headMasterMobileNo
                                      ? "is-invalid"
                                      : ""
                                  }`}
                                  id="headMasterMobileNo"
                                  value={formData.headMasterMobileNo} // Use formData
                                  onChange={handleChange} // Use handleChange
                                  placeholder={t("school.principalMobile", "")}
                                  maxLength={10}
                                  readOnly
                                />
                                {/* Display error inside or outside input-group based on styling */}
                                {errors.headMasterMobileNo && (
                                  <div className="invalid-feedback d-block">
                                    {errors.headMasterMobileNo}
                                  </div>
                                )}
                              </div>
                              {/* Or display error outside */}
                              {/* {errors.headMasterMobileNo && <div className="invalid-feedback d-block">{errors.headMasterMobileNo}</div>} */}
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="mb-4 bg-light p-3 rounded">
                        <h5 className="border-bottom pb-2 mb-3 fw-bold">
                          <BiIdCard className="me-2" />
                          {t("schoolInfo.changePassword", "Change password")}
                        </h5>
                        <div className="row g-3"></div>
                        <div className="col-md-6">
                          <label className="form-label fw-semibold small">
                            {t("school.password", "Password")}
                          </label>
                          <input
                            id="password"
                            type="password"
                            name="password"
                            className={`form-control form-control-sm ${
                              errors.password ? "is-invalid" : ""
                            }`}
                            value={formData.password}
                            onChange={handleChange}
                            placeholder="password"
                          />
                          {errors.password && (
                            <div className="invalid-feedback">
                              {errors.password}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* School Logo Section */}
                      <div className="card mb-3 border-0 bg-light">
                        <div className="card-body p-3">
                          <h5 className="card-title border-bottom pb-2 mb-3 fs-5 fw-bold">
                            <BiImageAdd />
                            {t("schoolInfo.schoolPhoto", "School photo")}
                          </h5>
                          <div className="row g-2">
                            <div className="col-md-6 mb-2">
                              <label
                                htmlFor="logo"
                                className="form-label fw-semibold small"
                              >
                                {t("schoolInfo.schoolLogo", "School Logo")}
                              </label>
                              {/* Display existing logo if available */}

                              <div className="input-group input-group-sm mb-2">
                                <input
                                  type="file"
                                  className={`form-control form-control-sm ${
                                    errors.logo ? "is-invalid" : ""
                                  }`} // Add error class if needed
                                  id="logo"
                                  onChange={handleChange} // Use handleChange
                                  accept="image/png, image/jpeg, image/gif" // Specify accepted types
                                />
                                <label
                                  className="input-group-text"
                                  htmlFor="logo"
                                >
                                  <BiUpload />
                                </label>
                              </div>
                              {/* Display selected file name */}
                              {formData.logo instanceof File && (
                                <div className="form-text small">
                                  {t("school.file", "Selected file")}{" "}
                                  {formData.logo.name}
                                </div>
                              )}
                              {errors.logo && (
                                <div className="invalid-feedback">
                                  {errors.logo}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Submit Button */}
                      <div className="d-flex justify-content-center mt-4">
                        <button
                          type="submit"
                          className="btn btn-primary btn-md px-4 py-2 rounded-pill shadow-sm"
                          disabled={isLoading}
                        >
                          {isLoading ? (
                            <>
                              <span
                                className="spinner-border spinner-border-sm me-2"
                                role="status"
                                aria-hidden="true"
                              ></span>
                              Saving...
                            </>
                          ) : (
                            <>
                              <i className="bi bi-check-circle me-2"></i>{" "}
                              {t("school.save", "Save")}
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          </div>
          {/* ---- END OF FORM JSX ---- */}
        </div>
      ) : (
        // --- DISPLAY VIEW ---
        <div className="container-fluid py-4">
          <div className="card shadow-lg border-0 rounded-lg overflow-hidden">
            {/* Header with gradient blue background */}
            <div className="position-absolute top-0 end-0 m-2">
              <Next
                classname={"btn bg-danger text-white btn-sm"}
                path={"/headmaster"}
                placeholder={"X"}
              ></Next>
            </div>
            <div
              className="card-header text-white py-3"
              style={{
                background: "linear-gradient(135deg, #1e88e5 0%, #0d47a1 100%)",
              }}
            >
              <div className="d-flex align-items-center">
                {schoolData?.logo && (
                  <div
                    className="bg-white p-2 rounded me-3"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <img
                      src={`data:image/jpeg;base64,${schoolData.logo}`}
                      alt={`${schoolData?.schoolName ?? "School"} Logo`}
                      style={{
                        height: "100px",
                        maxWidth: "120px",
                        objectFit: "contain",
                      }}
                    />
                  </div>
                )}
                <div>
                  <h2 className="mb-0 fw-bold">
                    {schoolData?.schoolName ?? "N/A"}
                  </h2>
                  <div className="d-flex align-items-center">
                    <span className="badge bg-white text-primary me-2">
                      UDISE:
                    </span>
                    <span>{schoolData?.udiseNo ?? "N/A"}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="card-body p-4">
              <div className="row g-4">
                {/* Basic Information */}
                <div className="col-lg-4">
                  <div className="p-3 h-100 border-start border-primary border-3">
                    <h5 className="text-primary mb-3">
                      <i className="bi bi-building me-2"></i>
                      {t("schoolInfo.basicInfo", "Basic information")}
                    </h5>
                    <table className="table table-borderless">
                      <tbody>
                        <tr>
                          <td
                            className="text-primary fw-bold ps-0"
                            style={{ width: "40%" }}
                          >
                            {t("school.email", "School email")}
                          </td>
                          <td>{schoolData?.schoolEmailId ?? "N/A"}</td>
                        </tr>
                        <tr>
                          <td className="text-primary fw-bold ps-0">
                            {t(
                              "schoolInfo.organizationName",
                              "Name of the organization"
                            )}
                          </td>
                          <td>{schoolData?.sansthaName ?? "N/A"}</td>
                        </tr>
                        <tr>
                          <td className="text-primary fw-bold ps-0">
                            {t("school.schoolslogan", "School slogan")}
                          </td>
                          <td>{schoolData?.schoolSlogan ?? "N/A"}</td>
                        </tr>
                        <tr>
                          <td className="text-primary fw-bold ps-0">
                            {t(
                              "schoolInfo.schoolApprovalNo",
                              "School Approval No"
                            )}
                          </td>
                          <td>{schoolData?.schoolApprovalNo ?? "N/A"}</td>
                        </tr>
                        <tr>
                          <td className="text-primary fw-bold ps-0">
                            {t(
                              "schoolInfo.principlemobile",
                              "Principals mobile number"
                            )}
                          </td>
                          <td>{schoolData?.headMasterMobileNo ?? "N/A"}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Location Information */}
                <div className="col-lg-4">
                  <div className="p-3 h-100 border-start border-primary border-3">
                    <h5 className="text-primary mb-3">
                      <i className="bi bi-geo-alt me-2"></i>
                      {t("schoolInfo.location", "Location information")}
                    </h5>
                    <table className="table table-borderless">
                      <tbody>
                        <tr>
                          <td
                            className="text-primary fw-bold ps-0"
                            style={{ width: "40%" }}
                          >
                            {t("schoolInfo.state", "State")}
                          </td>
                          <td>
                            {language === "mr"
                              ? schoolData?.state?.stateNameMr || "N/a"
                              : schoolData?.state?.stateNameEn || "N/a"}
                          </td>
                        </tr>
                        <tr>
                          <td className="text-primary fw-bold ps-0">
                            {t("schoolInfo.district", "District")}
                          </td>
                          <td>
                            {language === "mr"
                              ? schoolData?.district?.districtNameMr || "N/A"
                              : schoolData?.district?.districtNameEn || "N/A"}
                          </td>
                        </tr>
                        <tr>
                          <td className="text-primary fw-bold ps-0">
                            {t("schoolInfo.taluka", "Taluka")}
                          </td>
                          <td>
                            {language === "mr"
                              ? schoolData?.tehsil?.tehsilNameMr || "N/A"
                              : schoolData?.tehsil?.tehsilNameEn || "N/A"}
                          </td>
                        </tr>
                        <tr>
                          <td className="text-primary fw-bold ps-0">
                            {t("schoolInfo.village", "Village/Town")}
                          </td>
                          <td>
                            {language === "mr"
                              ? schoolData?.village?.villageNameMr || "N/A"
                              : schoolData?.village?.villageNameEn || "N/A"}
                          </td>
                        </tr>
                        <tr>
                          <td className="text-primary fw-bold ps-0">
                            {t("schoolInfo.pincode", "Pincode")}
                          </td>
                          <td>{schoolData?.pinCode ?? "N/A"}</td>
                        </tr>
                        {/* <tr>
                          <td className="text-primary fw-bold ps-0">
                            {t("schoolInfo.schoolLocation", "School Location")}
                          </td>
                          <td>{schoolData?.schoolPlace ?? "N/A"}</td>
                        </tr> */}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Academic Information */}
                <div className="col-lg-4">
                  <div className="p-3 h-100 border-start border-primary border-3">
                    <h5 className="text-primary mb-3">
                      <i className="bi bi-book me-2"></i>
                      {t("schoolInfo.eduInfo", "Educational information")}
                    </h5>
                    <table className="table table-borderless">
                      <tbody>
                        <tr>
                          <td
                            className="text-primary fw-bold ps-0"
                            style={{ width: "40%" }}
                          >
                            {t("schhol.circle", "Circle")}
                          </td>
                          <td>{schoolData?.board ?? "N/A"}</td>
                        </tr>
                        <tr>
                          <td className="text-primary fw-bold ps-0">
                            {t("school.circleDep", "Department of Circle")}
                          </td>
                          <td>{schoolData?.boardDivision ?? "N/A"}</td>
                        </tr>
                        <tr>
                          <td className="text-primary fw-bold ps-0">
                            {t("school.circleSerial", "Circle Serial No")}
                          </td>
                          <td>{schoolData?.boardIndexNo ?? "N/A"}</td>
                        </tr>
                        <tr>
                          <td className="text-primary fw-bold ps-0">
                            {t("schoolInfo.medium", "Medium")}
                          </td>
                          <td>{schoolData?.medium ?? "N/A"}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
                <div>
                  <button
                    className="btn btn-secondary"
                    onClick={() => {
                      setIsShowsForm(true);
                    }}
                  >
                    {t(
                      "schoolInfo.changeSchoolInfo",
                      "Change school information"
                    )}
                  </button>
                  <Next
                    classname={"btn btn-primary float-end"}
                    path={"/headmaster/class"}
                    placeholder={t("school.moveon", "Let's move on")}
                  ></Next>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default AddSchoolInfo;
