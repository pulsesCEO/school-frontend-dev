import React, { useEffect, useState } from "react";
import {
  BiUser,
  BiIdCard,
  BiEnvelope,
  BiPhone,
  BiLockAlt,
  BiBook,
  BiBriefcase,
  BiHide,
  BiShow,
} from "react-icons/bi";
import "../styling/formstyle.css";
import apiService from "../services/api.service";
import { jwtDecode } from "jwt-decode";
import Swal from "sweetalert2";
import { useNavigate } from "react-router-dom";
import { fetchAllUsernames } from "../services/fetchAllUsernames";
import { useLanguage } from "../services/LanguageContext";

function AddStaffMember() {
  const [formData, setFormData] = useState({
    fname: "",
    fathername: "",
    lname: "",
    username: "",
    email: "",
    mobile: "",
    password: "",
    standard: "",
    role: "",
    level: "",
  });
  const [errors, setErrors] = useState({});
  const [currentStaff, setCurrentStaff] = useState([]);
  const [username, setUsername] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [language, setLanguage] = useState("");
  const navigate = useNavigate();
  const school = jwtDecode(sessionStorage.getItem("token"))?.udiseNo;
  const isEnglish = (text) => {
    // Allows English letters, numbers, and common special characters
    return /^[A-Za-z0-9_.!@#$%^&*]*$/.test(text);
  };
  const passwordRegex =
    /^(?=(?:.*[A-Za-z]){4,})(?=(?:.*\d){3,})(?=.*[!@#$%^&*])[A-Za-z\d!@#$%^&*]+$/;

  const [showPassword, setShowPassword] = useState(false);

  function isOnlyMarathi(input) {
    const marathiRegex = /^[\u0900-\u097F\s.,'-]+$/;
    return marathiRegex.test(input);
  }

  const loadUsernames = async () => {
    const usernames = await fetchAllUsernames();
    setUsername(usernames);
  };

  useEffect(() => {
    apiService.getbyid("staff/getbyudise/", school).then((response) => {
      setCurrentStaff(response.data);
    });
    setLanguage(sessionStorage.getItem("userLanguage") || "en");
    loadUsernames();
  }, []);

  const { t } = useLanguage();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });

    const newErrors = {};
    if (name === "email") {
      if (!value) {
        newErrors.email = t("staff.email", "Enter e-mail");
      } else if (!/\S+@\S+\.\S+/.test(value)) {
        newErrors.email = t("staff.emailValid", "Enter valid e-mail");
      } else if (!isEnglish(value)) {
        newErrors.email = t(
          "staff.emailEng",
          "Please enter only English letters and numbers."
        );
      } else if (currentStaff.some((staff) => staff.email === value.trim())) {
        newErrors.email = t("staff.emailUsed", "This email is already in use.");
      }
    } else if (name === "fname" || name === "fathername" || name === "lname") {
      if (language === "mr") {
        if (!isOnlyMarathi(value)) {
          newErrors.lname = t(
            "staff.slogan",
            "Please use Marathi language only. To change language, press windows key + spacebar."
          );
        }
      }
    }

    // Mobile validation
    if (name === "mobile") {
      if (!value) {
        newErrors.mobile = t("staff.mobile", "Enter the mobile number");
      } else if (!/^[6-9]\d{9}$/.test(value)) {
        newErrors.mobile = t(
          "staff.Valid",
          "Enter a valid 10-digit mobile number."
        );
      } else if (currentStaff.some((staff) => staff.mobile === value.trim())) {
        newErrors.mobile = t(
          "staff.Used",
          "This mobile number is already in use."
        );
      }
    }

    // Username validation
    if (name === "username") {
      if (!value.trim()) {
        newErrors.username = t("staff.username", " Enter Username");
      } else if (!isEnglish(value.trim())) {
        newErrors.username = t(
          "staff.usernameEng",
          "Please enter only English letters and numbers."
        );
      } else if (username.some((staff) => staff === value.trim())) {
        newErrors.username = t(
          "staff.usernameUsed",
          "This username is already in use."
        );
      }
    }

    // Password validation
    if (name === "password") {
      if (!value.trim()) {
        newErrors.password = t("staff.password", "Enter Password");
      } else if (!isEnglish(value.trim())) {
        newErrors.password =
          ("staff.passwordEng",
          "Please enter only English letters and numbers.");
      } else if (!passwordRegex.test(value.trim())) {
        newErrors.password = t(
          "staff.passwordPattern",
          "The password must contain at least 4 letters, 3 numbers, and 1 special symbol (e.g. !@#$%^&*)."
        );
      }
    }

    setErrors(newErrors);
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.fname) {
      newErrors.fname = t("staff.firstname", "Enter first name");
    }
    if (!formData.fathername) {
      newErrors.fathername = t("staff.fathername", "Enter Father's name");
    }
    if (!formData.lname) {
      newErrors.lname = t("staff.lastname", "Enter last name");
    }
    if (!formData.username) {
      newErrors.username = t("staff.username", " Enter Username");
    }
    if (!formData.password) {
      newErrors.password = t("staff.password", "Enter Password");
    }
    if (!formData.email) {
      newErrors.email = t("staff.email", "Enter e-mail");
    }
    if (!formData.mobile) {
      newErrors.mobile = t("staff.mobile", "Enter the mobile number");
    }
    if (!formData.standard) {
      newErrors.standard = t(
        "staff.education",
        "Enter educational information"
      );
    }
    if (!formData.role) {
      newErrors.role = t("staff.role", "Choose a role");
    }
    if (!formData.level) {
      newErrors.level = t("staff.select", "Select the level");
    }

    if (currentStaff.some((staff) => staff.email === formData.email.trim())) {
      newErrors.email = t("staff.emailUsed", "This email is already in use.");
    }
    if (currentStaff.some((staff) => staff.mobile === formData.mobile.trim())) {
      newErrors.mobile = t(
        "staff.Used",
        "This mobile number is already in use."
      );
    }
    if (username.some((staff) => staff === formData.username.trim())) {
      newErrors.username = t(
        "staff.usernameUsed",
        "This username is already in use."
      );
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log("Form submitted:", formData);
    // TODO: Send formData to backend
    if (validateForm()) {
      const result = await Swal.fire({
        title: t("staff.accCreate", "Want to create an employee account?"),
        icon: "question",
        showCancelButton: true,
        showDenyButton: true,
        confirmButtonText: t("staff.save", "Save"),
        denyButtonText: t("staff.save&move", "Save and move on."),
        cancelButtonText: t("staff.cancel", "Cancel"),
      });

      if (result.isConfirmed || result.isDenied) {
        try {
          setIsLoading(true);
          const payload = { ...formData, school, status: "working" };
          console.log("Form submitted:", payload);
          await apiService.postdata("staff/", payload);

          await Swal.fire({
            title: t(
              "staff.sucess",
              "Employee information has been successfully edited..!"
            ),
            icon: "success",
            draggable: true,
          });

          if (result.isDenied) {
            navigate("/headmaster");
          }
        } catch (error) {
          console.error("Error:", error);
          Swal.fire(
            t("staff.error", 'Error!", "There was a problem saving the data.')
          );
        }
        setIsLoading(false);
        setFormData({
          fname: "",
          fathername: "",
          lname: "",
          username: "",
          email: "",
          mobile: "",
          password: "",
          standard: "",
          role: "",
          level: "",
        });
      }
    } else {
      alert(t("staff.alert", "Please check the form for errors."));
    }
  };

  return (
    <div className="container py-3">
      <div className="row justify-content-center">
        <div className="col-lg-10">
          <div className="card shadow-sm border-0 rounded-3">
            {/* Header */}
            <div className="card-header bg-primary bg-gradient text-white p-3 text-center">
              <h3 className="mb-0 fw-bold fs-4 heading-font">
                {t("staff.registration", "Faculty/Staff Registration")}
              </h3>
            </div>

            {/* Form Body */}
            <div className="card-body p-4">
              <form onSubmit={handleSubmit} className="fs-6">
                {/* Section 1: मूलभूत माहिती */}
                <div className="mb-4 bg-light p-3 rounded">
                  <h5 className="card-title border-bottom pb-2 mb-3 fs-5 fw-bold">
                    <BiUser className="me-2" />
                    {t("staff.basicInfo", "Basic Information")}
                  </h5>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label fw-semibold ">
                        {t("staff.firstName1", "First Name")}
                      </label>
                      <input
                        type="text"
                        name="fname"
                        className={`form-control form-control-sm ${
                          errors.fname ? "is-invalid" : ""
                        }`}
                        value={formData.fname}
                        onChange={handleChange}
                        placeholder={t("staff.firstName1", "First Name")}
                      />
                      {errors.fname && (
                        <div className="invalid-feedback">{errors.fname}</div>
                      )}
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold ">
                        {t("staff.fatherName1", "Father's Name")}
                      </label>
                      <input
                        type="text"
                        name="fathername"
                        className={`form-control form-control-sm ${
                          errors.fathername ? "is-invalid" : ""
                        }`}
                        value={formData.fathername}
                        onChange={handleChange}
                        placeholder={t("staff.fatherName1", "Father's Name")}
                      />
                      {errors.fathername && (
                        <div className="invalid-feedback">
                          {errors.fathername}
                        </div>
                      )}
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">
                        {t("staff.lastName1", "Last Name")}
                      </label>
                      <input
                        type="text"
                        name="lname"
                        className={`form-control form-control-sm ${
                          errors.lname ? "is-invalid" : ""
                        }`}
                        value={formData.lname}
                        onChange={handleChange}
                        placeholder={t("staff.lastName1", "Last Name")}
                      />
                      {errors.lname && (
                        <div className="invalid-feedback">{errors.lname}</div>
                      )}
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">
                        {t("staff.mobile1", "Mobile Number")}
                      </label>
                      <input
                        type="text"
                        name="mobile"
                        className={`form-control form-control-sm ${
                          errors.mobile ? "is-invalid" : ""
                        }`}
                        value={formData.mobile}
                        onChange={handleChange}
                        maxLength={10}
                        placeholder={t("staff.mobile1", "Mobile Number")}
                      />
                      {errors.mobile && (
                        <div className="invalid-feedback">{errors.mobile}</div>
                      )}
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">
                        {t("staff.email1", "E-mail")}
                      </label>
                      <input
                        type="email"
                        name="email"
                        className={`form-control form-control-sm ${
                          errors.email ? "is-invalid" : ""
                        }`}
                        value={formData.email}
                        onChange={handleChange}
                        placeholder={t("staff.email1", "E-mail")}
                      />
                      {errors.email && (
                        <div className="invalid-feedback">{errors.email}</div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Section 2: लॉगिन माहिती */}
                <div className="mb-4 bg-light p-3 rounded">
                  <h5 className="border-bottom pb-2 mb-3 fw-bold">
                    <BiIdCard className="me-2" />
                    {t("staff.login", "Login Information")}
                  </h5>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">
                        {t("staff.username1", "Username")}
                      </label>
                      <input
                        type="text"
                        name="username"
                        className={`form-control form-control-sm ${
                          errors.username ? "is-invalid" : ""
                        }`}
                        value={formData.username}
                        onChange={handleChange}
                        placeholder={t("staff.username1", "username")}
                      />
                      {errors.username && (
                        <div className="invalid-feedback">
                          {errors.username}
                        </div>
                      )}
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">
                        {t("staff.password1", "Password")}
                      </label>

                      <div className="input-group input-group-sm">
                        <input
                          type={showPassword ? "text" : "password"}
                          name="password"
                          className={`form-control ${
                            errors.password ? "is-invalid" : ""
                          }`}
                          value={formData.password}
                          onChange={handleChange}
                          placeholder={t("staff.password1", "Password")}
                        />

                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          onClick={() => setShowPassword(!showPassword)}
                          tabIndex={-1}
                        >
                          {showPassword ? <BiHide /> : <BiShow />}
                        </button>

                        {errors.password && (
                          <div className="invalid-feedback d-block">
                            {errors.password}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 3: शैक्षणिक माहिती */}
                <div className="mb-4 bg-light p-3 rounded">
                  <h5 className="border-bottom pb-2 mb-3 fw-bold">
                    <BiBook className="me-2" />
                    {t("staff.education", "Educational Information")}
                  </h5>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">
                        {t("staff.education1", "Education")}
                      </label>
                      <input
                        type="text"
                        name="standard"
                        className={`form-control form-control-sm ${
                          errors.standard ? "is-invalid" : ""
                        }`}
                        value={formData.standard}
                        onChange={handleChange}
                        placeholder={t("staff.education1", "-- Education --")}
                      />
                      {errors.standard && (
                        <div className="invalid-feedback">
                          {errors.standard}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Section 4: भूमिका व पातळी */}
                <div className="mb-4 bg-light p-3 rounded">
                  <h5 className="border-bottom pb-2 mb-3 fw-bold">
                    <BiBriefcase className="me-2" />
                    {t("staff.role&level", "Role & level")}
                  </h5>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">
                        {t("staff.role1", "Role")}
                      </label>
                      <select
                        name="role"
                        className={`form-select ${
                          errors.role ? "is-invalid" : ""
                        }`}
                        value={formData.role}
                        onChange={handleChange}
                      >
                        <option value="">
                          {t("staff.select", "-- Select --")}
                        </option>
                        <option value="TEACHER">
                          {t("staff.teacher", "Teacher")}
                        </option>
                        <option value="CLERK">
                          {t("staff.clerk", "Clerk")}
                        </option>
                      </select>
                      {errors.role && (
                        <div className="invalid-feedback">{errors.role}</div>
                      )}
                    </div>
                    <div className="col-md-6">
                      <label className="form-label fw-semibold">
                        {t("staff.level1", "Level")}
                      </label>
                      <select
                        name="level"
                        className={`form-select ${
                          errors.level ? "is-invalid" : ""
                        }`}
                        value={formData.level}
                        onChange={handleChange}
                      >
                        <option value="">
                          {t("staff.select", "-- Select --")}
                        </option>
                        <option value="PRIMARY">
                          {t("staff.primary", "Primary")}
                        </option>
                        <option value="PRIMARY">
                          {t("staff.upperprimary", "Upper Primary")}
                        </option>
                        <option value="SECONDARY">
                          {t("staff.secondary", "Secondary")}
                        </option>
                        <option value="HigherSecondary">
                          {t("staff.highsecondary", "Higher secondary")}
                        </option>
                      </select>
                      {errors.level && (
                        <div className="invalid-feedback">{errors.level}</div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Submit Button */}
                <div className="text-center mt-4">
                  <button
                    type="submit"
                    className="btn btn-primary px-4 py-2 rounded-pill shadow-sm"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <span
                          className="spinner-border spinner-border-sm me-2"
                          role="status"
                          aria-hidden="true"
                        ></span>
                        {t("staff.saving", "saving...")}
                      </>
                    ) : (
                      t("staff.save", "save")
                    )}{" "}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AddStaffMember;
