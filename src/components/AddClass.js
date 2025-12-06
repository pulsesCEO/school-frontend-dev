import React, { useEffect, useState } from "react";
import apiService from "../services/api.service";
import { jwtDecode } from "jwt-decode";
import Swal from "sweetalert2";
import Next from "./Next";
import { useLanguage } from "../services/LanguageContext";

function AddClass() {
  const [formData, setFormData] = useState({
    lowerClass: "",
    upperClass: "",
  });
  const { t } = useLanguage();

  const [divisionName, setDivisionName] = useState({ division: "" });
  const [classSaved, setClassSaved] = useState(false);
  const [allDivision, setAllDivision] = useState([]);
  const [errors, setErrors] = useState({});
  const [schools, setSchools] = useState([]);
  const [isShows, setIsShows] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const udiseNo = jwtDecode(sessionStorage.getItem("token"))?.udiseNo;

  const isEnglish = (text) => {
    return /^[A-Za-z_,\s-]*$/.test(text);
  };

  useEffect(() => {
    setIsLoading(true);
    Promise.all([
      apiService.getbyid("Division/getbyudise/", udiseNo),
      apiService.getbyid("standardmaster/getbyudise/", udiseNo),
    ])
      .then(([divisionsRes, standardsRes]) => {
        setAllDivision(divisionsRes.data);
        setSchools(standardsRes.data);
        setIsShows(standardsRes.data.length === 0);
      })
      .catch((error) => {
        console.error("Error fetching data:", error);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [udiseNo]);

  function handleChange(e) {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    const newErrors = { ...errors };
    if (name === "lowerClass") {
      if (!/^[0-9]*$/.test(value)) {
        newErrors.lowerClass = t(
          "addClass.numberError",
          "Please enter an English number."
        );
      } else {
        delete newErrors.lowerClass;
      }
    }

    if (name === "upperClass") {
      if (!/^[0-9]*$/.test(value)) {
        newErrors.upperClass = t(
          "addClass.numberError",
          "Please enter an English number."
        );
      } else {
        delete newErrors.upperClass;
      }
    }

    setErrors(newErrors);
  }

  function handlechangedivision(e) {
    const { name, value } = e.target;
    setDivisionName((prev) => ({ ...prev, [name]: value }));

    const newErrors = { ...errors };
    if (name === "division") {
      if (!isEnglish(value)) {
        newErrors.division = t(
          "addClass.divisionError",
          "Please use only English letters, commas or spaces."
        );
      } else {
        delete newErrors.division;
      }
    }

    setErrors(newErrors);
  }

  function validateClassForm() {
    const newErrors = {};
    if (!formData.lowerClass.trim()) {
      newErrors.lowerClass = t(
        "addClass.lowerClassError",
        "Junior grade required."
      );
    } else if (!/^[0-9]+$/.test(formData.lowerClass)) {
      newErrors.lowerClass = t(
        "addClass.lowerClassValideError",
        "Please enter a valid number"
      );
    }

    if (!formData.upperClass.trim()) {
      newErrors.upperClass = t(
        "addClass.highClassError",
        "Junior class required."
      );
    } else if (!/^[0-9]+$/.test(formData.upperClass)) {
      newErrors.upperClass = t(
        "addClass.lowerClassValideError",
        "Please enter a valid number"
      );
    } else if (parseInt(formData.upperClass) <= parseInt(formData.lowerClass)) {
      newErrors.upperClass = t(
        "addClass.highClassValideError",
        "The higher grade must be higher than the lower grade."
      );
    }

    return newErrors;
  }

  function handleSubmit(e) {
    e.preventDefault();
    const validationErrors = validateClassForm();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsLoading(true);
    const payload = { ...formData, udiseNo };
    apiService
      .postdata("standardmaster/", payload)
      .then(() => {
        setClassSaved(true);
        setFormData({ lowerClass: "", upperClass: "" });
      })
      .catch((error) => {
        console.error("Error saving class:", error);
        alert(
          t(
            "addClass.savingClassError",
            "An error occurred while saving the class. Please try again."
          )
        );
      })
      .finally(() => {
        setIsLoading(false);
      });
  }

  function validateDivisionForm() {
    const newErrors = {};
    if (!divisionName.division.trim()) {
      newErrors.division = t(
        "addclass.enterdivision",
        "Please enter the divisions"
      );
    } else if (!isEnglish(divisionName.division)) {
      newErrors.division = t(
        "addClass.divisionError",
        "Please use only English letters, commas or spaces."
      );
    }
    return newErrors;
  }

  function handleAddDivision() {
    const validationErrors = validateDivisionForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const divisionArray = divisionName.division
      .split(",")
      .map((item) => item.trim().toUpperCase())
      .filter((item) => item.length > 0);

    if (divisionArray.length === 0) {
      setErrors({
        division: t("class.valid", "Please enter at least one valid batch"),
      });
      return;
    }

    setIsLoading(true);
    const divisionPayload = {
      divisionName: divisionArray,
      schoolUdiseNo: udiseNo,
    };

    apiService
      .postdata("Division/", divisionPayload)
      .then((response) => {
        Swal.fire({
          title: t(
            "addClass.savingDivision",
            "The Divisions have been successfully recorded..!"
          ),
          icon: "success",
          draggable: true,
        });
        setDivisionName({ division: "" });
        setIsShows(false);

        return apiService.getbyid("Division/getbyudise/", udiseNo);
      })
      .catch((error) => {
        console.error("Error adding divisions:", error);
        alert(
          t(
            "addClass.savingClassError",
            "An error occurred while saving the class. Please try again."
          )
        );
      })
      .finally(() => {
        setIsLoading(false);
      });
  }

  if (isLoading) {
    return (
      <div
        className="d-flex justify-content-center align-items-center"
        style={{ height: "80vh" }}
      >
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">
            {t("addClass.loading", "Loading...")}
          </span>
        </div>
      </div>
    );
  }

  return (
    <>
      {isShows ? (
        <div className="container py-3">
          <div className="row justify-content-center">
            <div className="col-lg-8">
              <div className="card shadow-sm border-0 rounded-3">
                <div className="card-header bg-primary bg-gradient text-white p-3 text-center position-relative">
                  <div className="position-absolute top-0 end-0 m-2">
                    <Next
                      classname={"btn bg-danger text-white btn-sm"}
                      path={"/headmaster/school"}
                      placeholder={"X"}
                    ></Next>
                  </div>
                  <h3 className="mb-0 fw-bold fs-4 heading-font">
                    {t("addClass.classRegistration", "Class Registration")}
                  </h3>
                </div>

                <div className="card-body p-4">
                  <form onSubmit={handleSubmit} className="fs-6">
                    <div className="row">
                      <div className="col-md-6 mb-3">
                        <label className="form-label fw-semibold">
                          {t("addClass.juniorClass", "Junior Class")}
                        </label>
                        <input
                          type="text"
                          name="lowerClass"
                          className={`form-control ${
                            errors.lowerClass ? "is-invalid" : ""
                          }`}
                          value={formData.lowerClass}
                          placeholder={t("class.junior", "E.g. 1 for first")}
                          onChange={handleChange}
                          maxLength="2"
                        />
                        {errors.lowerClass && (
                          <div className="invalid-feedback">
                            {errors.lowerClass}
                          </div>
                        )}
                      </div>
                      <div className="col-md-6 mb-3">
                        <label className="form-label fw-semibold">
                          {t("addClass.highClass", "High Class")}
                        </label>
                        <input
                          type="text"
                          name="upperClass"
                          className={`form-control ${
                            errors.upperClass ? "is-invalid" : ""
                          }`}
                          value={formData.upperClass}
                          onChange={handleChange}
                          placeholder={t(
                            "class.high",
                            "Eg. 10 for 10th standard"
                          )}
                          maxLength="2"
                        />
                        {errors.upperClass && (
                          <div className="invalid-feedback">
                            {errors.upperClass}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="text-center mt-4">
                      <button
                        type="submit"
                        className="btn btn-primary px-4 py-2 rounded-pill shadow-sm"
                        disabled={isLoading}
                      >
                        {isLoading
                          ? t("class.load", "Processing...")
                          : t("class.save", "Save")}
                      </button>
                    </div>
                  </form>

                  {classSaved && (
                    <div className="mt-4">
                      <hr />
                      <h6 className="fw-semibold mb-3">
                        {t(
                          "addClass.note",
                          "Record the maximum number of Classes in your school."
                        )}
                      </h6>
                      <div>
                        <div className="d-flex gap-2 align-items-center">
                          <div className="flex-grow-1">
                            <input
                              type="text"
                              className={`form-control ${
                                errors.division ? "is-invalid" : ""
                              }`}
                              name="division"
                              value={divisionName.division}
                              onChange={handlechangedivision}
                              placeholder={t("class.example", "E.g A,B,C,D")}
                            />
                            {errors.division && (
                              <div className="invalid-feedback">
                                {errors.division}
                              </div>
                            )}
                          </div>
                          <button
                            className="btn btn-success"
                            onClick={handleAddDivision}
                            disabled={isLoading}
                          >
                            {isLoading
                              ? t("class.adding", "Adding...")
                              : t("class.add", "Add")}
                          </button>
                        </div>
                        <small className="text-muted">
                          {t(
                            "addClass.note2",
                            "Separate multiple Classes with commas."
                          )}
                        </small>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="container py-5">
          <div className="row justify-content-center">
            <div className="col-lg-8">
              <div className="card shadow-sm border-0 rounded-3">
                <div className="card-header bg-primary bg-gradient text-white p-3 text-center">
                  <div className="position-absolute top-0 end-0 m-2">
                    <Next
                      classname={"btn bg-danger text-white btn-sm"}
                      path={"/headmaster/school"}
                      placeholder={"X"}
                    ></Next>
                  </div>
                  <h3 className="mb-0 fw-bold fs-4 heading-font">
                    {t("addClass.schoolClass", "Classes in the school")}
                  </h3>
                </div>
                <div className="card-body p-4">
                  <div className="row row-cols-1 row-cols-md-3 g-4">
                    {schools.map((item, index) => (
                      <div className="col" key={index}>
                        <div className="card h-100 border-primary">
                          <div className="card-body text-center">
                            <h2 className="card-title display-1 text-primary">
                              {item.standard}
                            </h2>
                            <p className="card-text text-muted">
                              {t("addClass.class", "Class")} {item.standard}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="d-flex justify-content-center text-center mt-4 gap-3">
                    <div>
                      <button
                        className="btn btn-outline-primary"
                        onClick={() => setIsShows(true)}
                      >
                        {t("addClass.addClass", "Add New Class")}
                      </button>
                    </div>
                    <div>
                      <Next
                        classname={"btn btn-primary"}
                        path={"/headmaster/staff"}
                        placeholder={t("class.next", "Next")}
                      ></Next>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default AddClass;
