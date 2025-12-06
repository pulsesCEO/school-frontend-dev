import React, { useEffect, useState } from "react";
import apiService from "../services/api.service";
import Next from "./Next";
import Swal from "sweetalert2";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import { useLanguage } from "../services/LanguageContext";

function StateForm() {
  const [stateNameEn, setStateNameEn] = useState("");
  const [stateNameMr, setStateNameMr] = useState("");
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [allStates, setAllStates] = useState([]);
  const role = jwtDecode(sessionStorage.getItem("token"))?.role.toLowerCase();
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
        console.error("Error fetching states:", error);
      });
  }, []);
  const { t } = useLanguage();

  //   const handleChange = (e) => {
  //     const { value } = e.target;
  //     setStateName(value);

  //     const newError = {};
  //     // Clear previous error if user is typing
  //     if (errors.stateName) {
  //       setErrors((prev) => ({ ...prev, stateName: null }));
  //     }
  //     const isDuplicate = allStates.some(
  //       (item) => item.stateName.trim().toLowerCase() === value.toLowerCase()
  //     );
  //     if (isDuplicate) {
  //       newError.stateName = t("state.stateexist", "This state already exists.");
  //     }
  //     const currentLang = sessionStorage.getItem("language") || "en";
  //     if (!isOnlyMarathi(value)) {
  //       if (currentLang === "mr") {
  //         newError.stateName =
  //           "कृपया केवळ मराठी भाषा वापरा. भाषा बदलण्यासाठी windows key + स्पेसबार दबा";
  //       } else {
  //         newError.stateName = "";
  //       }
  //     }

  //     setErrors(newError);
  //   };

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

    if (stateNameMr && !isOnlyMarathi(stateNameMr)) {
      validationErrors.stateNameMr = t(
        "state.stateEnterOnlyMr",
        "Please type in only Marathi."
      );
    }

    const isDuplicate = allStates.some(
      (item) =>
        item.stateNameEn?.trim().toLowerCase() ===
          stateNameEn.trim().toLowerCase() ||
        item.stateNameMr?.trim() === stateNameMr.trim()
    );

    if (isDuplicate) {
      validationErrors.stateNameEn = t(
        "state.stateexist",
        "State already exists."
      );
    }

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const result = await Swal.fire({
      title: t("state.statesave", "Do you want to save the state?"),
      icon: "question",
      showCancelButton: true,
      showDenyButton: true,
      confirmButtonText: t("state.save", "Save"),
      denyButtonText: t("state.save&move", "Save & move on"),
      cancelButtonText: t("state.cancel", "Cancel"),
    });

    if (result.isConfirmed || result.isDenied) {
      try {
        await apiService.postdata("state/", {
          stateNameEn: stateNameEn.trim(),
          stateNameMr: stateNameMr.trim(),
        });

        await Swal.fire(t("state.sucess", "The state was saved."));
        setTimeout(() => setSubmitted(false), 1500);
        setSubmitted(true);
        setStateNameEn("");
        setStateNameMr("");
        setErrors({});
        // Refresh state list
        const response = await apiService.getdata("state/");
        setAllStates(response.data);

        if (result.isDenied) {
          navigate(`/${role}/district`);
        }
      } catch (error) {
        console.error("Error:", error);
        Swal.fire(
          t("state.error", "Error!", "There was a problem saving the data.")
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
                  path={`/${role}`}
                  placeholder={"X"}
                ></Next>
              </div>
              <h3 className="mb-0 fw-bold fs-4 heading-font">
                {t("state.stateEnter", "Enter the state")}
              </h3>
            </div>

            <div className="card-body p-4">
              <form onSubmit={handleSubmit} className="fs-6">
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
                    onChange={(e) => {
                      setStateNameEn(e.target.value);
                      setErrors((prev) => ({ ...prev, stateNameEn: null }));
                    }}
                    placeholder="Maharashtra"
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
                    onChange={(e) => {
                      const value = e.target.value;
                      setStateNameMr(value);

                      // Marathi validation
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
                    placeholder="महाराष्ट्र"
                  />
                  {errors.stateNameMr && (
                    <div className="invalid-feedback">{errors.stateNameMr}</div>
                  )}
                </div>
                <button type="submit" className="btn btn-success btn-sm">
                  {t("state.save", "Save")}
                </button>
                {submitted && (
                  <div className="mt-3 text-success">
                    {t(
                      "state.stateSucess1",
                      "The state was successfully saved!"
                    )}
                  </div>
                )}
                {/* <Next classname={'btn px-4 py-1 btn-primary btn-sm float-end'} path={'/developer/district'} placeholder={'पुढे चला'}></Next> */}
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default StateForm;
