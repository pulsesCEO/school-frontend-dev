import React, { useEffect, useRef, useState } from "react";
import apiService from "../services/api.service";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { jwtDecode } from "jwt-decode";
import { decodeId } from "../utils/idEncoder";
import { useLanguage } from "../services/LanguageContext";

function PresentyCertificate() {
  const { id: encodedId } = useParams();
  const id = decodeId(encodedId);
  const [studentData, setStudentData] = useState();
  const [academicData, setAcademicData] = useState();
  const [lastAcademicData, setLastAcademicData] = useState();
  const [attendanceData, setAttendanceData] = useState([]);
  const [logoData, setLogoData] = useState({});
  const [language, setLanguage] = useState("");

  const { t } = useLanguage();
  const udise = jwtDecode(sessionStorage.getItem("token"))?.udiseNo;
  const printContentRef = useRef(null);
  const navigate = useNavigate();
  const now = new Date();
  const monthsToAdd = 11;
  const monthnyear = `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, "0")}`;
  const endDate = new Date(now.getFullYear(), now.getMonth() + monthsToAdd, 1);
  const monthnyearend = `${endDate.getFullYear()}-${String(
    endDate.getMonth() + 1
  ).padStart(2, "0")}`;

  const A4_WIDTH_PX = 794;
  const A4_HEIGHT_PX = 900;

  useEffect(() => {
    apiService.getbyid("student/", id).then((response) => {
      console.log("Student Data:", response.data);
      setStudentData(response.data);
    });

    axios
      .get("http://localhost:8081/academic/student-school", {
        params: {
          studentId: id,
          schoolUdiseNo: udise,
        },
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionStorage.getItem("token")}`,
        },
      })
      .then((response) => {
        console.log("Academic Data:", response.data);
        setAcademicData("academic data" + response.data);

        // Now that we have academicData, call the last year data API
        apiService
          .getbyid("academicold/lastyear/", response.data.id)
          .then((lastYearResponse) => {
            console.log("Last Year Academic:", lastYearResponse.data);
            setLastAcademicData(lastYearResponse.data);
          })
          .catch((error) => {
            setLastAcademicData("No data found");
            alert(
              t(
                "presenty.previnfo",
                "Previous year's information is not available."
              )
            );
            navigate(`/clerk/reports/${id}`);
          });
      })
      .catch((error) => {
        console.error("Error fetching academic data:", error);
      });

    const fetchAcademia = async () => {
      try {
        const response = await apiService.getdata(
          `api/attendance/by-udise-monthnyear/${id}/${udise}/${monthnyearend}/${monthnyear}`
        );

        console.log(monthnyearend, monthnyear);

        setAttendanceData(response.data);
      } catch (err) {
        console.error("Error fetching academic data:", err);
      }
    };
    function calculateYearlyAttendancePercentage(attendanceData) {
      let totalPresent = 0;
      let totalWorking = 0;
      console.log(attendanceData);
      attendanceData.forEach((month) => {
        totalPresent += month.totalp || 0;
        totalWorking += month.workDays || 0;
      });
      console.log(totalPresent, totalWorking);
      if (totalWorking === 0) return 0;

      return ((totalPresent / totalWorking) * 100).toFixed(2); // returns string like "95.37"
    }

    fetchAcademia();
    const yearlyPercentage =
      calculateYearlyAttendancePercentage(attendanceData);

    getLogo();

    setLanguage(sessionStorage.getItem("userLanguage") || "en");
  }, [id, udise]);

  const getLogo = async () => {
    const response = await apiService.getbyid(`schoolLogo/byschool/`, udise);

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
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;700&display=swap" rel="stylesheet">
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
    navigate(`/clerk/reports/prsenty/${id}`);
  };

  return (
    <div className="container mt-3 mb-3">
      {/* Print Button */}
      <div className="d-flex justify-content-center mb-3">
        <button className="btn btn-primary" onClick={handlePrint}>
          Print 75% Presenty Certificate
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
                  <p className="small">
                    {studentData?.school?.schoolSlogan || ""}
                  </p>
                  <p className="">{studentData?.school?.sansthaName || ""}</p>
                  <h1 className="fs-4 fw-bold bg-secondary-subtle p-2">
                    {studentData?.school?.schoolName || ""}
                  </h1>
                  <p className="small  p-0 m-0">
                    <span className="fw-bold">
                      {t("presenty.taluka", "Taluka :-")}
                    </span>{" "}
                    {language === "mr"
                      ? studentData?.school?.tehsil?.tehsilNameMr || "__"
                      : studentData?.school?.tehsil?.tehsilNameEn || "__"}
                    ,{" "}
                    <span className="fw-bold">
                      {t("presenty.district", "District :-")}
                    </span>{" "}
                    {language === "mr"
                      ? studentData?.school?.district?.districtNameMr || "__"
                      : studentData?.school?.district?.districtNameEn || "__"}
                    ,{" "}
                    <span className="fw-bold">
                      {t("presenty.state", "State :-")}
                    </span>{" "}
                    {language === "mr"
                      ? studentData?.school?.state?.stateNameMr || "__"
                      : studentData?.school?.state?.stateNameEn || "__"}
                    ,{" "}
                    <span className="fw-bold">
                      {t("presenty.pincode", "Pincode :-")}
                    </span>{" "}
                    {studentData?.school?.pinCode},{" "}
                  </p>
                  <p className="small  border-top p-0 m-0 border-dark">
                    <span className="fw-bold">
                      {t("presenty.medium", "Medium :-")}
                    </span>{" "}
                    {studentData?.school?.medium},{" "}
                    <span className="fw-bold">
                      {t("presenty.board", "Board :-")}
                    </span>{" "}
                    {studentData?.school?.board},{" "}
                    <span className="fw-bold">
                      {t("presenty.boardsection", "Board section :-")}
                    </span>{" "}
                    {studentData?.school?.boardDivision},{" "}
                    <span className="fw-bold">
                      {t("presenty.boardno", "Education Board no-")}{" "}
                    </span>{" "}
                    {studentData?.school?.boardIndexNo}
                  </p>
                </div>
              </div>
            </div>

            {/* School Information */}
            <div className="border-top border-dark ">
              <div className="row py-2 ">
                <div className="col-5 mx-auto ">
                  <div className="d-flex ">
                    <p className="fw-bold p-0 m-0 ">SCHOOL U-DISE NO.:</p>
                    <p className="border-bottom border-dark flex-grow-1 p-0 m-0">
                      {studentData?.school?.udiseNo}
                    </p>
                  </div>
                </div>
                <div className="col-5 mx-auto">
                  <div className="d-flex ">
                    <p className="fw-bold p-0 m-0">E-MAIL ID:</p>
                    <p className="border-bottom border-dark flex-grow-1 p-0 m-0">
                      {studentData?.school?.schoolEmailId}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h2 className="text-center fw-bold">
                {t("presenty.certificate", "Certificate")}
              </h2>
            </div>

            <div className="row m-0">
              <div className="col-6 border-bottom border-end p-0">
                <div className="d-flex">
                  <div
                    className="fw-bold Cpadding border-top border-end border-start p-1"
                    style={{ width: "35%" }}
                  >
                    {t("presenty.apparId", "Apar ID:")}
                  </div>
                  <div className="Cpadding flex-grow-1 border-top p-1">
                    {studentData?.apparId || ""}
                  </div>
                </div>
              </div>
              <div className="col-6 border-bottom p-0">
                <div className="d-flex">
                  <div
                    className="fw-bold Cpadding border-end border-top p-1"
                    style={{ width: "35%" }}
                  >
                    {t("presenty.genNo", "Gen.Reg.No:")}
                  </div>
                  <div className="Cpadding flex-grow-1 border-end border-top p-1">
                    {studentData?.registerNumber || ""}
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
                    {t("presenty.studId", "Student ID :")}
                  </div>
                  <div className="Cpadding flex-grow-1 p-1">
                    {studentData?.studentId || ""}
                  </div>
                </div>
              </div>
              <div className="col-6 border-bottom p-0">
                <div className="d-flex">
                  <div
                    className="fw-bold Cpadding border-end p-1"
                    style={{ width: "35%" }}
                  >
                    {t("presenty.aadhar", "Aadhaar No:")}
                  </div>
                  <div className="Cpadding flex-grow-1 border-end p-1">
                    {studentData?.adhaarNumber || ""}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <p>
                {t("presenty.issued", "The certificate is issued")},{" "}
                {studentData?.gender === t("presenty.male", "Male")
                  ? t("presenty.kumar", "Kumar")
                  : t("presenty.kumari", "Kumari")}{" "}
                <span>
                  {studentData?.studentName} {studentData?.fatherName}{" "}
                  {studentData?.surName}{" "}
                </span>{" "}
                {t("presenty.currentyear", "Current year")}{" "}
                {academicData?.academicYear} {t("presenty.in", "in")}{" "}
                {academicData?.standard?.standard}
                {t("presenty.studying", "Studying in. Previous academic")}{" "}
                {lastAcademicData?.academicYear}{" "}
                {t("presenty.inyear", "in the year.")}{" "}
                {studentData?.gender === t("presenty.male", "Male")
                  ? t("presenty.his", "His")
                  : t("presenty.her", "Her")}{" "}
                {t(
                  "presenty.attendance",
                  "attendance was more than 75%. Certificates were issued on demand."
                )}
              </p>
            </div>
            <div className="row">
              <div className="col-6">
                <p>
                  {t("presenty.place", "Place :-")}{" "}
                  {studentData?.school?.village?.villageName}
                </p>
                <p>
                  {t("presenty.date", "Date :-")} {now.getDate()}-
                  {now.getMonth()}-{now.getFullYear()}
                </p>
              </div>
              <div className="col-6">
                <p>{t("presenty.principal", "Principal")}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PresentyCertificate;
