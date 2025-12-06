import React, { useEffect, useRef, useState } from "react";
import apiService from "../services/api.service";
import { useParams } from "react-router-dom";
import axios from "axios"; // Keep if apiService doesn't cover all auth cases
import { jwtDecode } from "jwt-decode";
import Swal from "sweetalert2"; // Keep for confirmations and errors
import "sweetalert2/dist/sweetalert2.min.css";
import CombinedDropdownInput from "./CombinedDropdownInput"; // Your custom component
import helper from "../services/helper.service";
import { decodeId } from "../utils/idEncoder";
import { useLanguage } from "../services/LanguageContext";

function BonafideCertificate() {
  const printContentRef = useRef(null);
  const [studentData, setStudentData] = useState(null);
  const { id: encodedId } = useParams();
  const studentId = decodeId(encodedId);
  const token = sessionStorage.getItem("token");
  const udise = token ? jwtDecode(token)?.udiseNo : null;
  const [academicData, setAcademicData] = useState(null);
  const [certificateReason, setCertificateReason] = useState("");
  const [reasonOptions, setReasonOptions] = useState([]); // For CombinedDropdownInput options
  const [isLoading, setIsLoading] = useState(false);
  const [isDataLoaded, setIsDataLoaded] = useState(false); // Tracks if student/academic data is loaded
  const [error, setError] = useState();
  const [logoData, setLogoData] = useState({});
  const [language, setLanguage] = useState("");
  const date = new Date();
  const { t } = useLanguage();

  const isOnlyMarathi = (input) => {
    const marathiRegex = /^[\u0900-\u097F\s,.'_-]+$/;
    return marathiRegex.test(input);
  };

  const A4_WIDTH_PX = 794; // Standard A4 width in pixels at 96dpi
  const A4_HEIGHT_PX = 1000; // Adjusted A4 height for your template

  // Effect 1: Fetch predefined reasons for the dropdown
  useEffect(() => {
    const fetchInitialReasons = async () => {
      if (!udise) {
        console.warn("UDISE number not available, cannot fetch reasons.");
        setIsLoading(false); // Stop initial loading if UDISE is missing
        return;
      }
      setIsLoading(true);
      try {
        // TODO: Replace 'bonafide/reasons' with your actual endpoint.
        // This endpoint should return an array of strings or objects like { id: ..., reasonText: "..." }
        const response = await apiService.getdata("bonafide/"); // Ensure apiService.getdata is defined and handles auth

        if (response && response.data) {
          // Assuming response.data is an array of objects like { id: ..., reasonText: "..." }
          // If it's an array of strings, just use response.data
          setReasonOptions(response.data.map((item) => item.reason) || []);
        } else {
          setReasonOptions([t("bonafied.noinfo", "No information received")]); // Fallback
        }
      } catch (error) {
        console.error("Error fetching reasons:", error);
        Swal.fire("Error", "Failed to load predefined reasons.", "error");
        setReasonOptions([
          t("bonafied.academicwork", "For academic work"),
          t("bonafied.govtwork", "For goverment work"),
          t("bonafied.scholarship", "For scholarship work"),
        ]); // Fallback
      } finally {
        setIsLoading(false);
      }
    };
    fetchInitialReasons();
    setLanguage(sessionStorage.getItem("userLanguage") || "en");
  }, [udise]);

  // Effect 2: Fetch student and academic data (runs once or if studentId/udise change)
  useEffect(() => {
    const fetchStudentAndAcademicData = async () => {
      if (!studentId || !udise) {
        setIsDataLoaded(false);
        return;
      }
      // Don't set isLoading to true here if reasons are still loading
      // Let the initial reason fetch control the initial isLoading state
      setIsLoading((prev) => (!prev ? true : prev)); // Set to true only if not already loading
      setIsDataLoaded(false);
      try {
        const [studentRes, academicRes] = await Promise.all([
          apiService.getbyid("student/", studentId),
          axios.get("http://localhost:8081/academic/student-school", {
            params: { studentId: studentId, schoolUdiseNo: udise },
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);
        setStudentData(studentRes.data);
        setAcademicData(academicRes.data);
        setIsDataLoaded(true);
      } catch (error) {
        console.error("Error fetching student/academic data:", error);
        Swal.fire(
          "Error",
          "Failed to load student or academic details.",
          "error"
        );
        setIsDataLoaded(false);
      } finally {
        setIsLoading(false);
      }
    };
    // Fetch data only if UDISE is present (implies reasons might also be fetched or attempted)
    if (udise) {
      fetchStudentAndAcademicData();
      getLogo();
    }
  }, [studentId, udise, token]);

  const getLogo = async () => {
    const response = await apiService.getbyid(`schoolLogo/byschool/`, udise);
    console.log(response.data);

    setLogoData(response.data);
  };

  const handleReasonInputChange = (id, value) => {
    console.log(value);

    if (!isOnlyMarathi(value)) {
      // console.log(value);

      console.log(!/^[\u0900-\u097F\s,.'_-]+$/.test(value));

      setError(true);
    } else {
      setError(false); // Clear error if input is valid
    }
    setCertificateReason(value);
  };

  const handleGenerateAndPrint = async () => {
    let flag = false;
    if (!certificateReason || certificateReason.trim() === "") {
      Swal.fire(
        t("bonafied.required", "Required"),
        t(
          "bonafied.specifycerti",
          "Please specify what the certificate is for"
        ),
        "warning"
      );
      return;
    }
    if (!isDataLoaded || !studentData || !academicData) {
      Swal.fire(
        t("bonafied.stop", "Stop"),
        t(
          "bonafied.refreshpage",
          "Student and academic information is loading or has failed. Please wait a moment or refresh the page"
        ),
        "info"
      );
      return;
    }
    if (!isOnlyMarathi(certificateReason)) {
      const lang = sessionStorage.getItem("language") || "en";

      Swal.fire(
        t("bonafied.required", "Required"), // ← untouched as you requested
        lang === "mr"
          ? "कृपया केवळ मराठी भाषा वापरा. भाषा बदलण्यासाठी Windows key + स्पेसबार दाबा"
          : "" // hide in English
      );

      return;
    }

    setIsLoading(true);
    try {
      const trimmedReason = certificateReason.trim();
      const isNewReason = !reasonOptions.some(
        (option) => option.toLowerCase() === trimmedReason.toLowerCase()
      );

      if (isNewReason) {
        // const { isConfirmed } = await Swal.fire({
        //     title: 'नवीन कारण?',
        //     text: `"${trimmedReason}" हे कारण नवीन आहे. तुम्हाला ते भविष्यातील वापरासाठी जतन करायचे आहे का?`,
        //     icon: 'question',
        //     showCancelButton: true,
        //     confirmButtonText: 'होय, जतन करा',
        //     cancelButtonText: 'नाही, फक्त वापरा',
        // });

        // if (isConfirmed) {
        //     try {
        //         // TODO: Use your endpoint: POST /bonafide/reasons/add or similar
        //         // Ensure apiService.post is correctly set up and sends auth token
        //         await apiService.post('bonafide/', { // Ensure endpoint and payload are correct
        //             reasonText: trimmedReason,
        //             // schoolUdise: udise // If reasons are school-specific
        //         });
        //         setReasonOptions(prev => { // Add to local options
        //             const newOptions = [...prev, trimmedReason];
        //             // Remove duplicates if any after adding
        //             return [...new Set(newOptions)];
        //         });
        //         Swal.fire('जतन केले!', 'नवीन कारण यशस्वीरित्या जतन केले गेले.', 'success');
        //         flag=true;
        //     } catch (saveError) {
        //         console.error("Error saving new reason:", saveError);
        //         Swal.fire('त्रुटी', 'नवीन कारण जतन करताना त्रुटी आली, परंतु प्रमाणपत्र तयार केले जाईल.', 'warning');
        //     }
        // }

        const bonafidePayload = {
          reason: trimmedReason,
          school: udise,
          // student: studentId,
          // location: "School Office"
        };
        const bonafideResponse = await apiService.post(
          "bonafide/",
          bonafidePayload
        );
        console.log("Bonafide record created:", bonafideResponse.data);
      }
      triggerPrint();
      setCertificateReason("");
    } catch (error) {
      console.error("Error generating bonafide certificate:", error);
      let errorMessage = t(
        "bonafied.errorcerti",
        "An error occurred while creating the certificate."
      );
      if (error.response) {
        if (error.response.status === 403) {
          errorMessage = t(
            "bonafied.notauthorizereq",
            "Your request is not authorized. Please log in again."
          );
        } else if (error.response.status === 400) {
          // this line
          errorMessage = `${t("bonafied.errorinreq", "Error in request")}: ${
            error.response.data?.message ||
            error.response.data ||
            t("bonafied.checkinfo", "Please check the information.")
          }`;
        } else {
          // this line
          errorMessage = `${t("bonafied.servererror", "Server error")}: ${
            error.response.status
          }`;
        }
      } else if (error.request) {
        errorMessage = t(
          "bonafied.norespserver",
          "No response from the server"
        );
      }
      Swal.fire(t("bonafied.error", "Error"), errorMessage, "error");
    } finally {
      setIsLoading(false);
    }
  };

  const triggerPrint = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      Swal.fire(
        t("bonafied.popuperror", "Please enable pop-up for print."),
        "error"
      );
      return;
    }
    const contentToPrint = printContentRef.current;
    if (!contentToPrint) {
      Swal.fire(
        t("bonafied.nocontent", "No content available to print."),
        "error"
      );
      return;
    }
    printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Bonafide Certificate</title>
                <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
                <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;700&display=swap" rel="stylesheet">
                <style>
                    @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } @page { size: A4; margin: 0; } .certificate-page { page-break-after: always; height: ${A4_HEIGHT_PX}px; } .certificate-page:last-child { page-break-after: auto; } }
                    body { font-family: 'Noto Sans Devanagari', sans-serif; margin: 0; padding: 0; } .print-container { width: ${A4_WIDTH_PX}px; margin: 0 auto; } .certificate-page { width: 100%; padding: 20px; box-sizing: border-box; } .bg-secondary-subtle { background-color: #e2e3e5; } .office-copy-label { position: absolute; right: 20px; top: 20px; font-style: italic; font-weight: bold; }
                </style>
            </head>
            <body> <div class="print-container">${contentToPrint.innerHTML}</div> <script> window.onload = function() { setTimeout(function() { window.print(); window.close(); }, 500); } </script> </body>
            </html>
        `);
    printWindow.document.close();
  };

  const CertificateTemplate = ({ isOfficeCopy = false }) => {
    if (!studentData || !academicData)
      return (
        <div className="text-center p-5">
          {t(
            "bonafied.certiinfo",
            "Loading information for the certificate..."
          )}
        </div>
      );
    console.log(studentData);

    return (
      <div
        className="border border-dark p-2 h-100"
        style={{ position: "relative" }}
      >
        {isOfficeCopy && <div className="office-copy-label">OFFICE COPY</div>}
        {/* Header Section */}
        <div className="row">
          <div className="col-3">
            <div className="border border-dark h-100 d-flex align-items-center justify-content-center">
              {logoData?.logo ? (
                <img
                  src={`data:image/jpeg;base64,${logoData.logo}`}
                  alt="School Logo"
                  style={{
                    maxWidth: "100%",
                    maxHeight: "100%",
                    objectFit: "contain",
                  }}
                />
              ) : (
                <p className="text-center fw-bold">logo</p>
              )}
            </div>
          </div>
          <div className="col-9">
            <div className="text-center">
              <p className="small">{studentData.school?.schoolSlogan || ""}</p>
              <p className="">{studentData.school?.sansthaName || ""}</p>
              <h1 className="fs-4 fw-bold bg-secondary-subtle p-2">
                {studentData.school?.schoolName || ""}
              </h1>
              <p className="small p-0 m-0">
                <span className="fw-bold">
                  {t("bonafied.taluka", "Taluka :-")}
                </span>{" "}
                {language === "mr"
                  ? studentData.school?.tehsil?.tehsilNameMr || ""
                  : studentData.school?.tehsil?.tehsilNameEn || ""}
                ,
                <span className="fw-bold">
                  {t("bonafied.district", "District :-")}
                </span>{" "}
                {language === "mr"
                  ? studentData.school?.district?.districtNameMr || ""
                  : studentData.school?.district?.districtNameEn || ""}
                ,
                <span className="fw-bold">
                  {t("bonafied.state", "State :-")}
                </span>{" "}
                {language === "mr"
                  ? studentData.school?.state?.stateNameMr || ""
                  : studentData.school?.state?.stateNameEn || ""}
                ,
                <span className="fw-bold">
                  {t("bonafied.pincode", "Pincode :-")}
                </span>{" "}
                {studentData.school?.pinCode || ""}
              </p>
              <p className="small border-top p-0 m-0 border-dark">
                <span className="fw-bold">
                  {t("bonafied.medium", "Medium :-")}
                </span>{" "}
                {studentData.school?.medium || ""},
                <span className="fw-bold">
                  {t("bonafied.board", "Board :-")}
                </span>{" "}
                {studentData.school?.board || ""},
                <span className="fw-bold">
                  {t("bonafied.boardsec", "Board section :-")}
                </span>{" "}
                {studentData.school?.boardDivision || ""},
                <span className="fw-bold">
                  {" "}
                  {t("bonafied.eduboardno", "Education board no :-")}
                </span>{" "}
                {studentData.school?.boardIndexNo || ""}
              </p>
            </div>
          </div>
        </div>

        {/* School Information */}
        <div className="border-top border-dark border-bottom">
          <div className="row py-2">
            <div className="col-5 mx-auto">
              <div className="d-flex">
                <p className="fw-bold p-0 m-0">SCHOOL U-DISE NO.:</p>
                <p className="border-bottom border-dark flex-grow-1 p-0 m-0">
                  {studentData.school?.udiseNo || ""}
                </p>
              </div>
            </div>
            <div className="col-5 mx-auto">
              <div className="d-flex">
                <p className="fw-bold p-0 m-0">E-MAIL ID:</p>
                <p className="border-bottom border-dark flex-grow-1 p-0 m-0">
                  {studentData.school?.schoolEmailId || ""}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div>
          <h2 className="text-center fw-bold">
            {t("bonafied.certificate", "Certificate")}
          </h2>
        </div>

        <div className="row m-0">
          <div className="col-6 border-bottom border-end p-0">
            <div className="d-flex">
              <div
                className="fw-bold Cpadding border-top border-end border-start p-1"
                style={{ width: "35%" }}
              >
                {t("bonafied.aparId", "Apar ID:")}
              </div>
              <div className="Cpadding flex-grow-1 border-top p-1">
                {studentData.apparId || ""}
              </div>
            </div>
          </div>
          <div className="col-6 border-bottom p-0">
            <div className="d-flex">
              <div
                className="fw-bold Cpadding border-end border-top p-1"
                style={{ width: "35%" }}
              >
                {t("bonafied.genNo", "Gen.Reg.No.:")}
              </div>
              <div className="Cpadding flex-grow-1 border-end border-top p-1">
                {studentData.registerNumber || ""}
              </div>
            </div>
          </div>
        </div>

        <div className="row m-0">
          <div className="col-6 border-bottom border-end p-0">
            <div className="d-flex">
              <div
                className="fw-bold Cpadding border-end border-start p-1"
                style={{ width: "35%" }}
              >
                {t("bonafied.studId", "Student ID:")}
              </div>
              <div className="Cpadding flex-grow-1 p-1">
                {studentData.studentId || ""}
              </div>
            </div>
          </div>
          <div className="col-6 border-bottom p-0">
            <div className="d-flex">
              <div
                className="fw-bold Cpadding border-end p-1"
                style={{ width: "35%" }}
              >
                {t("bonafied.adharno", "Aadhaar No. :")}
              </div>
              <div className="Cpadding flex-grow-1 border-end p-1">
                {studentData.adhaarNumber || ""}
              </div>
            </div>
          </div>
        </div>

        <div className="pt-3">
          <p>
            {t("bonafied.issuedcerti", "The certificate is issued,")}
            {studentData.gender === t("bonafied.male", "Male")
              ? t("bonafied.kumar", "Kumar")
              : t("bonafied.kumari", "Kumari")}{" "}
            <span className="fw-bold">
              {studentData.studentName} {studentData.fatherName}{" "}
              {studentData.surName}{" "}
            </span>
            {studentData.gender === t("bonafied.male", "Male")
              ? t("bonafied.this", "from")
              : t("bonafied.This", "from")}{" "}
            {t("bonafied.date", "date")}{" "}
            <span className="fw-bold">
              {helper.formatISODateToDMY(studentData.admissionDate, "-")}
            </span>{" "}
            {t("bonafied.dateit", " of academic year")}{" "}
            <span className="fw-bold">{academicData.academicYear}</span>{" "}
            {t("bonafied.upto", "up to")}{" "}
            {t("bonafied.honest", "honest of this school")}{" "}
            {studentData.gender === t("bonafied.male", "Male")
              ? t("bonafied.student", "Student")
              : t("bonafied.student", "student")}{" "}
            {academicData.status === "learning"
              ? t("bonafied.is", "is")
              : t("bonafied.was", "was/was")}
            .
            {studentData.gender === t("bonafied.male", "Male")
              ? t("bonafied.he", "He")
              : t("bonafied.she", "She")}{" "}
            {t("bonafied.since", "since")}{" "}
            <span className="fw-bold">{academicData.academicYear}</span>{" "}
            {t("bonafied.thisyear", "this year")}{" "}
            <span className="fw-bold">{academicData.standard?.standard}</span>{" "}
            {t("bonafied.grade", "grade studying")}{" "}
            {academicData.status === "learning"
              ? t("bonafied.is", "is")
              : t("bonafied.was", "was/was")}
            .<br />
            {t("bonafied.regibook", "From the school registration book")}{" "}
            {studentData.gender === t("bonafied.male", "Male")
              ? t("bonafied.his", "his")
              : t("bonafied.her", "her")}{" "}
            {t("bonafied.datebirth", "Date of birth (digits)")}{" "}
            <span className="fw-bold">
              {helper.formatISODateToDMY(studentData.dateOfBirth, "-")}
            </span>{" "}
            {t("bonafied.thisisdob", ".Date of birth (alphabetical)")}{" "}
            <span className="fw-bold">{studentData.dateOfBirthInWord}</span>{" "}
            {t("bonafied.birthplace", " & birthplace")}{" "}
            <span className="fw-bold">
              {language === "mr"
                ? studentData.birthPlace?.birthPlaceNameMr || "____"
                : studentData.birthPlace?.birthPlaceNameEn || "____"}
            </span>{" "}
            {t("bonafied.taluka", "taluka")}{" "}
            <span className="fw-bold">
              {language === "mr"
                ? studentData.tehasilOfBirth?.tehsilNameMr || "____"
                : studentData.tehasilOfBirth?.tehsilNameEn || "____"}
            </span>{" "}
            {t("bonafied.district", "district")}{" "}
            <span className="fw-bold">
              {language === "mr"
                ? studentData.districtOfBirth?.districtNameMr || "____"
                : studentData.districtOfBirth?.districtNameEn || "____"}
            </span>{" "}
            {t("bonafied.state", "state")}{" "}
            <span className="fw-bold">
              {language === "mr"
                ? studentData.stateOfBirth?.stateNameMr || "____"
                : studentData.stateOfBirth?.stateNameEn || "____"}
            </span>{" "}
            {/* आहे. */}
            {studentData.gender === t("bonafied.male", "Male")
              ? t("bonafied.his1", "His")
              : t("bonafied.her1", "Her")}{" "}
            {t("bonafied.religion", "religion is")}{" "}
            <span className="fw-bold">{studentData.religion || "____"}</span>{" "}
            {t("bonafied.caste", "caste")}{" "}
            <span className="fw-bold">{studentData.caste || "____"} </span>
            {t("bonafied.subcaste", "subcaste")}{" "}
            <span className="fw-bold">{studentData.subCast || "____"}</span>{" "}
            {t("bonafied.asperknow", "As far as I know")}{" "}
            {studentData.gender === t("bonafied.male", "Male")
              ? t("bonafied.his1", "His")
              : t("bonafied.her1", "Her")}{" "}
            {t("bonafied.behaviour", "behavior is good.")}
            {t("bonafied.certidemands", "This certificate is on demand")}{" "}
            <span className="fw-bold">
              {certificateReason ||
                t("bonafied.notmentionedreason", "The reason is not mentioned")}
            </span>{" "}
            {t("bonafied.putwork", "it is being put to work.")}
          </p>
        </div>

        <div className="row mt-4">
          <div className="col-6">
            <p>
              {t("bonafied.place", "Place :-")}{" "}
              {studentData?.school?.village?.villageName}
            </p>
            <p>
              {t("bonafied.date", "Date :-")} {date.getDate()}-{date.getMonth()}
              -{date.getFullYear()}
            </p>
          </div>
          <div className="col-6">
            {isOfficeCopy ? (
              <>
                <p>
                  {t("bonafied.truecopy", "True copy :-")}{" "}
                  <strong>Office Copy</strong>
                </p>
                <p>
                  {t("bonafied.signature", "Signature :")} ___________________
                </p>
                <p>{t("bonafied.name", "name:")} ___________________</p>
                <p>
                  {t("bonafied.Mobileno", "mobile no.")}/
                  {t("bonafied.adharno", "Aadhaar No")}: ___________________
                </p>
              </>
            ) : (
              <p className="text-center">
                {t("bonafied.principal", "Principal")}
              </p>
            )}
          </div>
        </div>

        {/* ... (rest of your certificate template code) ... */}
      </div>
    );
  };

  if (isLoading && !isDataLoaded) {
    return (
      <div
        className="d-flex justify-content-center align-items-center"
        style={{ height: "100vh" }}
      >
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="ms-2">
          {t("bonafied.loading", "Information is loading...")}
        </p>
      </div>
    );
  }

  return (
    <div className="container mt-3 mb-3">
      <div className="row my-4 justify-content-center">
        <div className="col-md-8 col-lg-7">
          <div className="card shadow rounded-3 border-0">
            <div className="card-header bg-primary bg-gradient text-white py-3 text-center">
              <h4 className="fw-bold mb-0">
                {t("bonafied.reasoncerticate", "Reason for certification")}
              </h4>
            </div>
            <div className="card-body p-4">
              {error &&
                (sessionStorage.getItem("language") || "en") === "mr" && (
                  <div
                    className="alert alert-warning d-flex align-items-center mb-3"
                    role="alert"
                  >
                    <i className="bi bi-exclamation-triangle-fill me-2 fs-5"></i>
                    <div>
                      कृपया केवळ मराठी भाषा वापरा. भाषा बदलण्यासाठी Windows key
                      + स्पेसबार दाबा
                    </div>
                  </div>
                )}

              <div className="mb-4">
                <CombinedDropdownInput
                  label={t(
                    "bonafied.selectreason",
                    "Select a reason or type a new one."
                  )}
                  id="certificateReasonInput"
                  value={certificateReason}
                  onChange={handleReasonInputChange}
                  required={true}
                  options={reasonOptions}
                  className="col-lg-12"
                />
              </div>

              <div className="d-grid gap-2 mt-4">
                <button
                  className="btn btn-primary btn-lg py-2 rounded-pill shadow-sm"
                  onClick={handleGenerateAndPrint}
                  disabled={
                    !certificateReason.trim() || isLoading || !isDataLoaded
                  }
                >
                  {isLoading && isDataLoaded ? (
                    <>
                      <span
                        className="spinner-border spinner-border-sm me-2"
                        role="status"
                        aria-hidden="true"
                      ></span>
                      {t("bonafied.printing", "Printing...")}
                    </>
                  ) : (
                    <>
                      <i className="bi bi-printer-fill me-2"></i>
                      {t(
                        "bonafied.create&print",
                        "Create and print a certificate"
                      )}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {isDataLoaded &&
        studentData &&
        academicData &&
        certificateReason &&
        certificateReason.trim() !== "" && (
          <>
            {/* Optional: Display selected reason above the certificate */}
            {/* <div className="alert alert-info mt-3 text-center">
                        निवडलेले कारण: <strong>{certificateReason}</strong>
                    </div> */}
            <div className="d-flex justify-content-center mb-2">
              <div
                ref={printContentRef}
                style={{
                  width: `${A4_WIDTH_PX}px`,
                  backgroundColor: "white",
                  fontFamily: "'Noto Sans Devanagari', sans-serif",
                  border: "1px solid #eee", // Light border for preview
                  boxShadow: "0 0 10px rgba(0,0,0,0.1)", // Subtle shadow
                }}
              >
                <div className="certificate-page">
                  <CertificateTemplate />
                </div>
                <div className="certificate-page">
                  <CertificateTemplate isOfficeCopy={true} />
                </div>
              </div>
            </div>
          </>
        )}
      {isLoading &&
        isDataLoaded && ( // Loader specifically for when "Generate and Print" is clicked
          <div className="text-center mt-3">
            <div className="spinner-border text-success" role="status">
              <span className="visually-hidden">Generating...</span>
            </div>
            <p>{t("bonafied.beingprep", "Certificate is being prepared...")}</p>
          </div>
        )}
    </div>
  );
}

export default BonafideCertificate;
