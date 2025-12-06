import React, { useEffect, useRef, useState } from "react";
import apiService from "../services/api.service";
import { useParams } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import helper from "../services/helper.service";
import { decodeId } from "../utils/idEncoder";
import { useLanguage } from "../services/LanguageContext";

function LCnewdownload() {
  const { id: encodedId } = useParams();
  const id = decodeId(encodedId);
  const printContentRef = useRef(null);

  const [leavingInfo, setLeavingInfo] = useState(null);
  const [error, setError] = useState(null);
  const [isduplicate, setIsDuplicate] = useState(false); // Initialize with false
  const udise = jwtDecode(sessionStorage.getItem("token"))?.udiseNo;
  const [date, setDate] = useState("");
  const [logoData, setLogoData] = useState({});
  const [language, setLanguage] = useState("");
  const { t } = useLanguage();

  const A4_WIDTH_PX = 794;
  const A4_HEIGHT_PX = 900;

  useEffect(() => {
    const callData = async () => {
      const response = await apiService.getbyid(
        `leavinginfo/getbystudentId/${id}/udise/`,
        udise
      );
      try {
        if (response.data) {
          setLeavingInfo(response.data);
          console.log(response);
          console.log(response.data);

          // Assuming printed: true means it's NOT a duplicate (original)
          setIsDuplicate(response.data.newlcprinted);
          console.log(isduplicate);
          const date = new Date();
          setDate(date);
        } else {
          setError("No data received from server");
        }
      } catch (err) {
        setError("Error fetching data: " + (err.message || "Unknown error"));
        console.error("API error:", err);
      }
    };
    callData();
    getLogo();
    setLanguage(sessionStorage.getItem("userLanguage") || "en");
  }, [id]);

  const getLogo = async () => {
    const response = await apiService.getbyid(`schoolLogo/byschool/`, udise);
    console.log(response.data);

    setLogoData(response.data);
  };

  const handlePrint = () => {
    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      alert("Please allow pop-ups to print the document");
      return;
    }

    const contentToPrint = printContentRef.current;

    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Leaving Certificate</title>
            <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
            <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@500;700&display=swap" rel="stylesheet">
            <style>
                @media print {
                    body {
                        -webkit-print-color-adjust: exact;
                        print-color-adjust: exact;
                    }
                    @page {
                        size: A4;
                        margin: 0;
                    }
                }
                body {
                    font-family: 'Noto Sans Devanagari', sans-serif;
                }
                .print-container {
                    width: ${A4_WIDTH_PX}px;
                    min-height: ${A4_HEIGHT_PX}px;
                    padding: 20px;
                    margin: 0 auto;
                }
                .bg-secondary-subtle {
                    background-color: #e2e3e5;
                }
            </style>
        </head>
        <body>
            <div class="print-container">
                ${contentToPrint.innerHTML}
            </div>
            <script>
                window.onload = function() {
                    setTimeout(function() {
                        window.print();
                        window.close();
                    }, 500);
                }
            </script>
        </body>
        </html>
    `);

    printWindow.document.close();

    // After delay (enough for print window to load and print), ask for confirmation
    setTimeout(() => {
      const isPrinted = window.confirm(
        t(
          "lcnewdownload.printsucess",
          "Did you receive the print successfully?"
        )
      );
      if (isPrinted) {
        if (isduplicate === true) {
          apiService
            .putdata(
              `leavinginfo/newlc/duplicate-count/${id}/udise/`,
              null,
              udise
            )
            .then(() => alert(t("lcnewdownload.thankyou", "Thank you!")))
            .catch((err) => console.error("Duplicate count error", err));
          // axios.put(`http://localhost:8080/leavinginfo/lc/duplicate-count/${id}/udise/${udise}`).then((response)=>{
          //     console.log(response.data);

          // })
        } else {
          apiService
            .putdata(`leavinginfo/marknewlcprinted/${id}/udise/`, null, udise)
            .then(() => alert(t("lcnewdownload.thankyou", "Thank you!")))
            .catch((err) => console.error("Mark printed error", err));
        }
      } else {
        console.log("User cancelled or said print failed");
      }
    }, 1000); // Slightly delayed to ensure print is done
  };

  if (error) {
    return <div className="alert alert-danger m-3">{error}</div>;
  }

  if (!leavingInfo) {
    return (
      <div
        className="d-flex justify-content-center align-items-center"
        style={{ height: "100vh" }}
      >
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <>
      <style>
        {`
                .Cpadding {
                    padding:3px;
                }
                `}
      </style>

      <div className="container mt-3 mb-3">
        {/* Print Button */}
        <div className="d-flex justify-content-center mb-3">
          <button className="btn btn-primary" onClick={handlePrint}>
            Print Leaving Certificate
          </button>
        </div>

        {/* A4 Preview Container */}
        <div className="d-flex justify-content-center mb-2">
          <div
            ref={printContentRef}
            style={{
              width: `${A4_WIDTH_PX}px`,
              minHeight: `${A4_HEIGHT_PX}px`,
              backgroundColor: "white",
              padding: "20px",
              boxShadow: "0 0 10px rgba(0,0,0,0.1)",
              fontFamily: "'Noto Sans Devanagari', sans-serif",
            }}
          >
            {/* Your exact original design content */}
            <div className="border border-dark p-2">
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
                    <p className="small m-0 p-0">
                      {leavingInfo?.schoolUdise?.schoolSlogan || ""}
                    </p>
                    <p className=" m-0 p-0">
                      {leavingInfo?.schoolUdise?.sansthaName || ""}
                    </p>
                    <h1 className="fs-4 fw-bold bg-secondary-subtle p-2">
                      {leavingInfo?.schoolUdise?.schoolName || ""}
                    </h1>
                    <p className="small  p-0 m-0">
                      <span className="fw-bold">
                        {t("lcnewdownload.taluka", "Taluka :-")}
                      </span>{" "}
                      {language === "mr"
                        ? leavingInfo?.schoolUdise?.tehsil?.tehsilNameMr || "__"
                        : leavingInfo?.schoolUdise?.tehsil?.tehsilNameEn ||
                          "__"}
                      ,{" "}
                      <span className="fw-bold">
                        {t("lcnewdownload.district", "District :-")}
                      </span>{" "}
                      {language === "mr"
                        ? leavingInfo?.schoolUdise?.district?.districtNameMr ||
                          "__"
                        : leavingInfo?.schoolUdise?.district?.districtNameEn ||
                          "__"}
                      ,{" "}
                      <span className="fw-bold">
                        {t("lcnewdownload.state", "State :-")}
                      </span>{" "}
                      {language === "mr"
                        ? leavingInfo?.schoolUdise?.state?.stateNameMr || "__"
                        : leavingInfo?.schoolUdise?.state?.stateNameEn || "__"}
                      ,{" "}
                      <span className="fw-bold">
                        {t("lcnewdownload.pincode", "Pincode :-")}
                      </span>{" "}
                      {leavingInfo?.schoolUdise?.pinCode},{" "}
                    </p>
                    <p className="small  border-top p-0 m-0 border-dark">
                      <span className="fw-bold">
                        {t("lcnewdownload.medium", "Medium :-")}
                      </span>{" "}
                      {leavingInfo?.schoolUdise?.medium},{" "}
                      <span className="fw-bold">
                        {t("lcnewdownload.board", "Board :-")}
                      </span>{" "}
                      {leavingInfo?.schoolUdise?.board},{" "}
                      <span className="fw-bold">
                        {("lcnewdownload.boardsec", "Board section :-")}
                      </span>{" "}
                      {leavingInfo?.schoolUdise?.boardDivision},{" "}
                      <span className="fw-bold">
                        {("lcnewdownload.eduboard", "Education board no :-")}{" "}
                      </span>{" "}
                      {leavingInfo?.schoolUdise?.boardIndexNo}
                    </p>
                  </div>
                </div>
              </div>

              {/* School Information */}
              <div className="border-top border-dark ">
                <div className="row py-1">
                  <div className="col-5 mx-auto ">
                    <div className="d-flex ">
                      <p className="fw-bold p-0 m-0 ">SCHOOL U-DISE NO.:</p>
                      <p className="border-bottom border-dark flex-grow-1 p-0 m-0">
                        {leavingInfo?.schoolUdise?.udiseNo}
                      </p>
                    </div>
                  </div>
                  <div className="col-5 mx-auto">
                    <div className="d-flex ">
                      <p className="fw-bold p-0 m-0">E-MAIL ID:</p>
                      <p className="border-bottom border-dark flex-grow-1 p-0 m-0">
                        {leavingInfo?.schoolUdise?.schoolEmailId}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="text-center fw-bold border-top border-dark">
                <span>SCHOOL APPROVEL NO.</span>{" "}
                {leavingInfo?.schoolUdise?.schoolApprovalNo}
              </div>

              {/* Title */}
              <div className="text-center bg-secondary-subtle border-bottom border-top border-dark py-1">
                <h3 className=" fw-bold p-0 m-0">
                  शाळा सोडल्याचा दाखला (SCHOOL LEAVING CERTIFICATE)
                </h3>
              </div>

              <div className="text-center bg-secondary-subtle border-bottom border-dark">
                <p className="small py-1 p-0 m-0">
                  (या प्रमाणपत्रामध्ये कोणत्याहीप्रकारचा बदल केल्यास प्रमाणपत्र
                  देणारी संस्था हा बदल स्वीकारणार नाही.)
                  <br />
                  सदर प्रमाणपत्र देणाऱ्या प्राधीकाऱ्याच्या शिक्क्यावाचून व
                  स्वाक्षरीवाचून नियमभंग केल्यास शिक्षास पात्र राहील.
                  <br />
                  (NO CHANGE IN ANY ENTRY OF THIS LEAVING CERTIFICATE IS
                  RECOGNISED BY THE AUTHORITY
                  <br />
                  ISSUING THE LEAVING CERTIFICATE INFRINGEMENT OF THE RULE WILL
                  BE PUNISHED WITH RUSTICATION)
                </p>
              </div>

              {/* Student Information */}
              {isduplicate === false ? (
                <div className="mb-2">
                  <div className="border-bottom border-dark mb-2">
                    <div className="row py-1">
                      <div className="col-6">
                        <div className="d-flex">
                          <p className="fw-bold me-2 p-0 m-0">
                            {t(
                              "lcnewdownload.genregino",
                              "General register No:"
                            )}
                          </p>
                          <p className="p-0 m-0">
                            {leavingInfo?.studentId?.registerNumber}
                          </p>
                        </div>
                      </div>
                      <div className="col-6 mx-auto">
                        <div className="d-flex">
                          <p className="fw-bold me-2 p-0 m-0">
                            {t("lcnewdownload.lcno", "L.C. Number :")}
                          </p>
                          <p className="p-0 m-0">{leavingInfo?.lcNumber}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mb-2">
                  <div className="border-bottom border-dark ">
                    <div className="row py-1">
                      <div className="col-5">
                        <div className="d-flex">
                          <p className="fw-bold me-2 p-0 m-0">
                            {t(
                              "lcnewdownload.genregino",
                              "General register No:"
                            )}
                          </p>
                          <p className="p-0 m-0">
                            {leavingInfo?.studentId?.registerNumber}
                          </p>
                        </div>
                      </div>
                      <div className="col-3 text-center">
                        <div className="d-flex align-items-center justify-content-center ">
                          <h4 className="fw-bold m-0 p-0">DUPLICATE</h4>
                        </div>
                      </div>
                      <div className="col-4 mx-auto">
                        <div className="d-flex">
                          <p className="fw-bold me-2 p-0 m-0">
                            {t("lcnewdownload.lcno", "L.C. Number :")}
                          </p>
                          <p className="p-0 m-0">{leavingInfo?.lcNumber}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="border-bottom border-dark text-center m-0 p-0">
                    <p className="m-0 p-0 fw-bold">
                      {t("lcnewdownload.firstcitation", "First citation")} (1 st
                      L.C) L.C NO: {leavingInfo?.lcNumber}{" "}
                      {t("lcnewdownload.and", "and")}
                      L.C Date:{" "}
                      {helper.formatISODateToDMY(leavingInfo?.lcDate, "-")}{" "}
                      {t("lcnewdownload.givenunder", "it was given under")}{" "}
                    </p>
                  </div>
                </div>
              )}

              <div className="row">
                <div className="col-12">
                  <div className="">
                    {/* Appar ID */}
                    <div className="fw-bold p-0 m-0 d-flex align-items-center mb-2">
                      <span className="me-2">
                        {t("lcnewdownload.aparid", "Apar ID:")}
                      </span>
                      <div className="d-flex">
                        {leavingInfo?.studentId?.apparId
                          ?.toString()
                          ?.split("")
                          .map((digit, index) => (
                            <div
                              key={index}
                              className="border border-black  px-2 text-center"
                              style={{ minWidth: "20px" }}
                            >
                              {digit}
                            </div>
                          ))}
                      </div>
                    </div>

                    {/* Student ID */}
                    <div className="fw-bold p-0 m-0 d-flex align-items-center mb-2">
                      <span className="me-2">
                        {t("lcnewdownload.studid", "Student ID:")}
                      </span>
                      <div className="d-flex">
                        {leavingInfo?.studentId?.registerNumber
                          ?.toString()
                          ?.split("")
                          .map((digit, index) => (
                            <div
                              key={index}
                              className="border border-black  px-2 text-center"
                              style={{ minWidth: "20px" }}
                            >
                              {digit}
                            </div>
                          ))}
                      </div>
                    </div>

                    {/* Aadhaar Number */}
                    <div className="fw-bold p-0 m-0 d-flex align-items-center">
                      <span className="me-2">
                        {t("lcnewdownload.adhar", "Aadhaar Number:")}
                      </span>
                      <div className="d-flex">
                        {leavingInfo?.studentId?.adhaarNumber
                          ?.toString()
                          ?.split("")
                          .map((digit, index) => (
                            <div
                              key={index}
                              className="border border-black px-2 text-center"
                              style={{ minWidth: "20px" }}
                            >
                              {digit}
                            </div>
                          ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="border border-dark mt-2">
                {/* Student Full Name + Father's Name */}
                <div className="row m-0">
                  <div className="col-7 border-bottom border-end p-0">
                    <div className="d-flex">
                      <div
                        className="fw-bold Cpadding  border-end"
                        style={{ width: "45%" }}
                      >
                        {t("lcnewdownload.studname", "Student's full name:")}
                      </div>
                      <div className="Cpadding flex-grow-1">
                        {leavingInfo?.studentId?.studentName}{" "}
                        {leavingInfo?.studentId?.fatherName}{" "}
                        {leavingInfo?.studentId?.surName}
                      </div>
                    </div>
                  </div>
                  <div className="col-5 border-bottom p-0">
                    <div className="d-flex">
                      <div
                        className="fw-bold Cpadding border-end"
                        style={{ width: "50%" }}
                      >
                        {t("lcnewdownload.fathername", " Father's Name :")}
                      </div>
                      <div className="Cpadding flex-grow-1">
                        {leavingInfo?.studentId?.fatherName}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Surname + Mother's Name */}
                <div className="row m-0">
                  <div className="col-6 border-bottom border-end p-0">
                    <div className="d-flex">
                      <div
                        className="fw-bold Cpadding border-end"
                        style={{ width: "50%" }}
                      >
                        {t("lcnewdownload.lastname", "last name")}
                      </div>
                      <div className="Cpadding flex-grow-1">
                        {leavingInfo?.studentId?.surName}
                      </div>
                    </div>
                  </div>
                  <div className="col-6 border-bottom p-0">
                    <div className="d-flex">
                      <div
                        className="fw-bold Cpadding border-end"
                        style={{ width: "50%" }}
                      >
                        {t("lcnewdownload.mothername", "Mother's Name : ")}
                      </div>
                      <div className="Cpadding flex-grow-1">
                        {leavingInfo?.studentId?.motherName}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Nationality + Mother Tongue */}
                <div className="row m-0">
                  <div className="col-6 border-bottom border-end p-0">
                    <div className="d-flex">
                      <div
                        className="fw-bold Cpadding border-end"
                        style={{ width: "50%" }}
                      >
                        {t("lcnewdownload.nationality", "Nationality:")}
                      </div>
                      <div className="Cpadding flex-grow-1">
                        {leavingInfo?.studentId?.nationality}
                      </div>
                    </div>
                  </div>
                  <div className="col-6 border-bottom p-0">
                    <div className="d-flex">
                      <div
                        className="fw-bold Cpadding border-end"
                        style={{ width: "50%" }}
                      >
                        {t("lcnewdownload.mothertongue", "Mother Tongue:")}
                      </div>
                      <div className="Cpadding flex-grow-1">
                        {leavingInfo?.studentId?.motherTongue}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Religion + Caste + Subcaste */}
                <div className="row m-0">
                  <div className="col-4 border-bottom border-end p-0">
                    <div className="d-flex">
                      <div
                        className="fw-bold Cpadding border-end"
                        style={{ width: "50%" }}
                      >
                        {t("lcnewdownload.religion", "Religion:")}
                      </div>
                      <div className="Cpadding flex-grow-1">
                        {leavingInfo?.studentId?.religion}
                      </div>
                    </div>
                  </div>
                  <div className="col-4 border-bottom border-end p-0">
                    <div className="d-flex">
                      <div
                        className="fw-bold Cpadding border-end"
                        style={{ width: "50%" }}
                      >
                        {t("lcnewdownload.caste", "Caste:")}
                      </div>
                      <div className="Cpadding flex-grow-1">
                        {leavingInfo?.studentId?.caste}
                      </div>
                    </div>
                  </div>
                  <div className="col-4 border-bottom p-0">
                    <div className="d-flex">
                      <div
                        className="fw-bold Cpadding border-end"
                        style={{ width: "50%" }}
                      >
                        {t("lcnewdownload.subcaste", "Sub-caste:")}
                      </div>
                      <div className="Cpadding flex-grow-1">
                        {leavingInfo?.studentId?.subCast}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Birth Place + Birth Tehsil */}
                <div className="row m-0">
                  <div className="col-6 border-bottom border-end p-0">
                    <div className="d-flex">
                      <div
                        className="fw-bold Cpadding border-end"
                        style={{ width: "50%" }}
                      >
                        {t("lcnewdownload.birthplace", "Place of Birth:")}
                      </div>
                      <div className="Cpadding flex-grow-1">
                        {language === "mr"
                          ? leavingInfo?.studentId?.birthPlace
                              ?.birthPlaceNameMr || "__"
                          : leavingInfo?.studentId?.birthPlace
                              ?.birthPlaceNameEn || "__"}
                      </div>
                    </div>
                  </div>
                  <div className="col-6 border-bottom p-0">
                    <div className="d-flex">
                      <div
                        className="fw-bold Cpadding border-end"
                        style={{ width: "50%" }}
                      >
                        {t("lcnewdownload.birthtaluka", "Taluka of Birth:")}
                      </div>
                      <div className="Cpadding flex-grow-1">
                        {/* {leavingInfo?.studentId?.tehasilOfBirth?.tehsilName} */}
                        {language === "mr"
                          ? leavingInfo?.studentId?.tehasilOfBirth
                              ?.tehsilNameMr || "__"
                          : leavingInfo?.studentId?.tehasilOfBirth
                              ?.tehsilNameEn || "__"}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Birth District + Birth State */}
                <div className="row m-0">
                  <div className="col-6 border-bottom border-end p-0">
                    <div className="d-flex">
                      <div
                        className="fw-bold Cpadding border-end"
                        style={{ width: "50%" }}
                      >
                        {t("lcnewdownload.birthdistrict", "District of Birth:")}
                      </div>
                      <div className="Cpadding flex-grow-1">
                        {/* {leavingInfo?.studentId?.districtOfBirth?.districtName} */}
                        {language === "mr"
                          ? leavingInfo?.studentId?.districtOfBirth
                              ?.districtNameMr || "__"
                          : leavingInfo?.studentId?.districtOfBirth
                              ?.districtNameEn || "__"}
                      </div>
                    </div>
                  </div>
                  <div className="col-6 border-bottom p-0">
                    <div className="d-flex">
                      <div
                        className="fw-bold Cpadding border-end"
                        style={{ width: "50%" }}
                      >
                        {t("lcnewdownload.birthstate", "State of Birth:")}
                      </div>
                      <div className="Cpadding flex-grow-1">
                        {language === "mr"
                          ? leavingInfo?.studentId?.stateOfBirth?.stateNameMr ||
                            "__"
                          : leavingInfo?.studentId?.stateOfBirth?.stateNameEn ||
                            "__"}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Date of Birth (Numeric + Words) */}
                <div className="row m-0">
                  <div className="col-6 border-bottom border-end p-0">
                    <div className="d-flex">
                      <div
                        className="fw-bold Cpadding border-end"
                        style={{ width: "50%" }}
                      >
                        {t("lcnewdownload.dob", "Date of birth (in numbers):")}
                      </div>
                      <div className="Cpadding flex-grow-1">
                        {helper.formatISODateToDMY(
                          leavingInfo?.studentId?.dateOfBirth,
                          "-"
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="col-6 border-bottom p-0">
                    <div className="d-flex">
                      <div
                        className="fw-bold Cpadding border-end"
                        style={{ width: "50%" }}
                      >
                        {t("lcnewdownload.letter", "(Letters) :")}
                      </div>
                      <div className="Cpadding flex-grow-1">
                        {leavingInfo?.studentId?.dateOfBirthInWord}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Previous School (Full width) */}
                <div className="row m-0">
                  <div className="col-12 border-bottom p-0">
                    <div className="d-flex">
                      <div
                        className="fw-bold Cpadding border-end"
                        style={{ width: "30%" }}
                      >
                        {t(
                          "lcnewdownload.beforeschool",
                          "School before coming to this school:"
                        )}
                      </div>
                      <div className="Cpadding flex-grow-1"></div>
                    </div>
                  </div>
                </div>

                {/* Admission Date + Standard */}
                <div className="row m-0">
                  <div className="col-6 border-bottom border-end p-0">
                    <div className="d-flex">
                      <div
                        className="fw-bold Cpadding border-end"
                        style={{ width: "50%" }}
                      >
                        {t("lcnewdownload.entrydate", "Entry date :")}
                      </div>
                      <div className="Cpadding flex-grow-1">
                        {helper.formatISODateToDMY(
                          leavingInfo?.studentId?.admissionDate
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="col-6 border-bottom p-0">
                    <div className="d-flex">
                      <div
                        className="fw-bold Cpadding border-end"
                        style={{ width: "50%" }}
                      >
                        {t("lcnewdownload.class", "Class :")}
                      </div>
                      <div className="Cpadding flex-grow-1">
                        {
                          leavingInfo?.studentId?.whichStandardAdmitted
                            ?.standard
                        }
                      </div>
                    </div>
                  </div>
                </div>

                {/* Progress + Behavior */}
                <div className="row m-0">
                  <div className="col-6 border-bottom border-end p-0">
                    <div className="d-flex">
                      <div
                        className="fw-bold Cpadding border-end"
                        style={{ width: "50%" }}
                      >
                        {t("lcnewdownload.studyprogss", "Study Progress:")}
                      </div>
                      <div className="Cpadding flex-grow-1">
                        {leavingInfo?.progress}
                      </div>
                    </div>
                  </div>
                  <div className="col-6 border-bottom p-0">
                    <div className="d-flex">
                      <div
                        className="fw-bold Cpadding border-end"
                        style={{ width: "50%" }}
                      >
                        {t("lcnewdownload.behaviour", "Behavior:")}
                      </div>
                      <div className="Cpadding flex-grow-1">
                        {leavingInfo?.behavior}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Leaving Date (Full width) */}
                <div className="row m-0">
                  <div className="col-12 border-bottom p-0">
                    <div className="d-flex">
                      <div
                        className="fw-bold Cpadding border-end"
                        style={{ width: "40%" }}
                      >
                        {t(
                          "lcnewdownload.scholdateleave",
                          "Date of leaving school:"
                        )}
                      </div>
                      <div className="Cpadding flex-grow-1">
                        {helper.formatISODateToDMY(
                          leavingInfo?.dateOfLeavingSchool
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Studying Standard (Full width) */}
                <div className="row m-0">
                  <div className="col-12 border-bottom p-0">
                    <div className="d-flex">
                      <div
                        className="fw-bold Cpadding border-end"
                        style={{ width: "40%" }}
                      >
                        {t(
                          "lcnewdownload.whenwherestudy",
                          "In which grade and since when were you studying"
                        )}
                      </div>
                      <div className="Cpadding flex-grow-1">
                        {
                          leavingInfo?.studentId?.whichStandardAdmitted
                            ?.standard
                        }
                      </div>
                    </div>
                  </div>
                </div>

                {/* Reason for Leaving (Full width) */}
                <div className="row m-0">
                  <div className="col-12 border-bottom p-0">
                    <div className="d-flex">
                      <div
                        className="fw-bold Cpadding border-end"
                        style={{ width: "30%" }}
                      >
                        {t(
                          "lcnewdownload.reasonofleave",
                          "Reason for leaving school:"
                        )}
                      </div>
                      <div className="Cpadding flex-grow-1">
                        {leavingInfo?.reasonOfLeavingSchool}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Remarks (Full width) */}
                <div className="row m-0">
                  <div className="col-12 p-0">
                    <div className="d-flex">
                      <div
                        className="fw-bold Cpadding border-end"
                        style={{ width: "20%" }}
                      >
                        {t("lcnewdownload.remark", "Remark")}
                      </div>
                      <div className="Cpadding flex-grow-1">
                        {leavingInfo?.remark}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              {/* 103.174.87.5:8080 */}
              {/* Footer Section */}
              <div className="mt-3">
                <p>
                  {t(
                    "lcnewdownload.schoolinfo",
                    " The above information is based on the school's daily assessment"
                  )}
                </p>
                <div className="d-flex justify-content-between mt-3">
                  <p>
                    {t("lcnewdownload.date", "Date:")}
                    {date.getDate()}-{date.getMonth()}-{date.getFullYear()}
                  </p>
                  <p>{t("lcnewdownload.classteacher", "Class teacher")}</p>
                  <p>{t("lcnewdownload.teacher", "Teacher")}</p>
                  <p>{t("lcnewdownload.principal", "Principal")}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default LCnewdownload;
