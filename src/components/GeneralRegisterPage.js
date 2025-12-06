import React, { useState, useEffect, useRef } from "react";
import { Container, Table, Button, Spinner, Row, Col } from "react-bootstrap";
import { Printer, ChevronLeft, ChevronRight, X } from "lucide-react";
import apiService from "../services/api.service";
import { jwtDecode } from "jwt-decode";
import * as XLSX from "xlsx";
import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import { useLanguage } from "../services/LanguageContext";
import { useNavigate } from "react-router-dom";

const GeneralRegisterPage = () => {
  const [registerData, setRegisterData] = useState([]);
  const [schoolInfo, setSchoolInfo] = useState({});
  const [loading, setLoading] = useState(false);
  const udise = jwtDecode(sessionStorage.getItem("token"))?.udiseNo;
  const language = sessionStorage.getItem("userLanguage");
  const navigate=useNavigate();
  const { t } = useLanguage();

  useEffect(() => {
    fetchSchoolInfo();
    fetchRegisterData();
  }, []);

  const fetchSchoolInfo = async () => {
    try {
      const response = await apiService.getdata("school/");
      console.log(response.data);
      setSchoolInfo(response.data);
    } catch (error) {
      console.error("Error fetching school info:", error);
    }
  };

  const fetchRegisterData = async () => {
    setLoading(true);
    try {
      const response = await apiService.getdata(
        `student/getByStudentLeavingInfo/${udise}`
      );
      console.log(response.data);
      setRegisterData(response.data);
    } catch (error) {
      console.error("Error fetching register data:", error);
    }
    setLoading(false);
  };

  const handleClose=()=>{
    navigate(-1);
  }

  const formatDate = (dateString) => {
    if (!dateString) return "--";
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  };

  const convertStandard = (num, language) => {
  if (!num) return "--";

  const number = Number(num);

  // English ordinal format
  const getEnglishOrdinal = (n) => {
    const s = ["th", "st", "nd", "rd"];
    const v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  };

  // Marathi mapping
  const marathiMap = {
    1: "१ ली",
    2: "२ री",
    3: "३ री",
    4: "४ थी",
    5: "५ वी",
    6: "६ वी",
    7: "७ वी",
    8: "८ वी",
    9: "९ वी",
    10: "१० वी",
    11: "११ वी",
    12: "१२ वी",
  };

  if (language === "mr") {
    return marathiMap[number] || num;
  } else {
    return getEnglishOrdinal(number);
  }
};


  const handleExcelDownload = async () => {
    if (!registerData || registerData.length === 0) {
      alert("No data available to export");
      return;
    }

    // Create a new workbook
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("General Register");

    // Add heading (merged across all columns)
    const headingRow = worksheet.addRow([
      t("generalRegister.heading", "General Register"),
    ]);
    worksheet.mergeCells(`A1:AJ1`);
    headingRow.getCell(1).font = {
      name: "Arial",
      size: 20,
      bold: true,
    };
    headingRow.getCell(1).alignment = {
      horizontal: "center",
      vertical: "middle",
    };
    headingRow.getCell(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFDDEBF7" },
    };

    const schoolNameText = `${t("generalRegister.schoolName","NAME OF THE SCHOOL")} : ${schoolInfo[0]?.schoolName || "School Name Not Available"},${" "}
    ${t("generalRegister.tehsil", "TAHASIL")} : ${language === "mr" ? schoolInfo[0]?.tehsil.tehsilNameMr : schoolInfo[0]?.tehsil.tehsilNameEn},${" "}
    ${t("generalRegister.district", "DISTRICT")} : ${language === "mr" ? schoolInfo[0]?.district?.districtNameMr || "--" : schoolInfo[0]?.district?.districtNameEn || "--"},${" "}
    ${t("generalRegister.state", "STATE")} : ${language === "mr" ? schoolInfo[0]?.state?.stateNameMr || "--" : schoolInfo[0]?.state?.stateNameEn || "--"},${" "}
    ${t("generalRegister.pinCode", "PIN CODE NO")} : ${schoolInfo[0]?.pinCode},${" "}
    ${t("generalRegister.medium", "MEDIUM")} : ${schoolInfo[0]?.medium}
    `;
    // Add school name (merged across all columns)
    const schoolRow = worksheet.addRow([schoolNameText]);
    worksheet.mergeCells(`A2:AJ2`);
    schoolRow.getCell(1).font = {
      name: "Arial",
      size: 14,
      bold: true,
    };
    schoolRow.getCell(1).alignment = {
      horizontal: "center",
      vertical: "middle",
    };
    schoolRow.getCell(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFE2EFDA" },
    };

    const SchoolInfo=`${t("generalRegister.board", "BOARD")} : ${schoolInfo[0]?.board},${" "} 
    ${t("generalRegister.division", "DIVISION")} : ${schoolInfo[0]?.boardDivision},${" "}
    ${t("generalRegister.indexNo", "INDEX NO")} : ${schoolInfo[0]?.boardIndexNo},${" "}
    ${t("generalRegister.udiseNo", "UDISE NO")} : ${schoolInfo[0]?.udiseNo},${" "}
    ${t("generalRegister.emailId", "E-mail Id")} : ${schoolInfo[0]?.schoolEmailId}
    `;

    // Add empty row
    const schoolInfoRow= worksheet.addRow([SchoolInfo]);
    worksheet.mergeCells(`A3:AJ3`);
    schoolInfoRow.getCell(1).font = {
      name: "Arial",
      size: 14,
      bold: true,
    };
    schoolInfoRow.getCell(1).alignment = {
      horizontal: "center",
      vertical: "middle",
    };
    schoolInfoRow.getCell(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFE2EFDA" },
    };

    // Define headers
    const headers = [
      t("generalRegister.columnsGrNumber","GENERAL REGISTER NO"),
      t("generalRegister.columnsAparId", "APPAR ID"),
      t("generalRegister.columnsStudentId", "STUDENT ID"),
      t("generalRegister.columnsAadhaar", "AADHAAR NUMBER"),
      t("generalRegister.columnsGender", "GENDER"),
      t("generalRegister.columnsStudentName", "STUDENT NAME"),
      t("generalRegister.columnsMotherName", "MOTHER'S NAME"),
      t("generalRegister.columnsNationality", "NATIONALITY"),
      t("generalRegister.columnsMotherTongue", "MOTHER TONGUE"),
      t("generalRegister.columnsReligion", "RELIGION"),
      t("generalRegister.columnsSubCaste", "SUB CASTE"),
      t("generalRegister.columnsSubCaste", "SUB CASTE"),
      t("generalRegister.columnsBirthPlace", "PLACE OF BIRTH"),
      t("generalRegister.columnsBirthTehsil", "TAHASIL OF BIRTH"),
      t("generalRegister.columnsBirthDistrict", "DISTRICT OF BIRTH"),
      t("generalRegister.columnsDobNumber", "DATE OF BIRTH (IN NUMBER)"),
      t("generalRegister.columnsDobWords","DATE OF BIRTH (IN WORDS)"),
      t("generalRegister.columnsPreviousSchoolUdise","PREVIOUS SCHOOL UDISE"),
      t("generalRegister.columnsAdmissionDate", "ADMISSION DATE"),
      t("generalRegister.columnsAdmittedStdClass", "IN WHICH STANDARD AND CLASS ADMITTED"),
      t("generalRegister.columnsProgress", "PROGRESS"),
      t("generalRegister.columnsBehaviour", "BEHAVIOR"),
      t("generalRegister.columnsDateLeaving","DATE OF LEAVING SCHOOL"),
      t("generalRegister.columnsStdSinceWhen","IN WHICH STANDARD AND SINCE WHEN WAS HE STUDYING"),
      t("generalRegister.columnsReasonLeaving","REASON OF LEAVING SCHOOL"),
      t("generalRegister.columnsRemark", "REMARK"),
      t("generalRegister.columnsLcNumberDate", "L.C. NUMBER AND DATE"),
      t("generalRegister.columnsOtherRemarks", "OTHER REMARKS"),
      t("generalRegister.columnsCurrentStd", "CURRENT YEAR STANDARD"),
      t("generalRegister.columnsCurrentDiv","CURRENT YEAR DIVISION"),
      t("generalRegister.columnsCasteCategory","CASTE CATEGORY"),
      t("generalRegister.columnsEbc", "EBC INFORMATION"),
      t("generalRegister.columnsMinority","MINORITY INFORMATION"),
      t("generalRegister.columnsAddress", "RESIDENTIAL ADDRESS"),
      t("generalRegister.columnsMobile", "MOBILE NO"),
      t("generalRegister.columnsScholarship","ELIGIBLE FOR WHICH SCHOLARSHIP")
    ];

    // Add headers row
    const headerRow = worksheet.addRow(headers);
    headerRow.font = {
      bold: true,
      color: { argb: "FFFFFFFF" },
    };
    headerRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF2F75B5" },
    };
    headerRow.alignment = {
      horizontal: "center",
      vertical: "middle",
    };

    // Add data rows
    registerData.forEach((row, index) => {
      const dataRow = [
        index + 1,
        row.student?.apparId || "--",
        row.student?.studentId || "--",
        row.student?.adhaarNumber || "--",
        row.student?.gender || "--",
        `${row.student?.surName || "--"} ${row.student?.studentName || "--"} ${
          row.student?.fatherName || "--"
        }`,
        row.student?.motherName || "--",
        row.student?.nationality || "--",
        row.student?.motherTongue || "--",
        row.student?.religion || "--",
        row.student?.caste || "--",
        row.student?.subCaste || "--",
        language === "mr"
          ? row.student?.birthPlace?.birthPlaceNameMr || "--"
          : row.student?.birthPlace?.birthPlaceNameEn || "--",
        language === "mr"
          ? row.student?.tehasilOfBirth?.tehsilNameMr || "--"
          : row.student?.tehasilOfBirth?.tehsilNameEn || "--",
        language === "mr"
          ? row.student?.districtOfBirth?.districtNameMr || "--"
          : row.student?.districtOfBirth?.districtNameEn || "--",
        formatDate(row.student?.dateOfBirth),
        row.student?.dateOfBirthInWord || "--",
        row.student?.lastSchoolUdiseNo || "--",
        formatDate(row.student?.admissionDate),
        convertStandard(row.student?.whichStandardAdmitted?.standard,language),
        row.leavingInfo?.progress || "--",
        row.leavingInfo?.behavior || "--",
        formatDate(row.leavingInfo?.dateOfLeavingSchool),
        `${convertStandard(row.student?.whichStandardAdmitted?.standard,language)} ${formatDate(row.student?.admissionDate)}`,
        row.leavingInfo?.reasonOfLeavingSchool || "--",
        row.leavingInfo?.remark || "--",
        `${row.leavingInfo?.id || "--"} ${language==="mr" ?"दिनांक" :"Date"} ${formatDate(row.leavingInfo?.lcDate)}`,
        row.leavingInfo?.otherRemark || "--",
        convertStandard(row.AcademicCurrent?.standard?.standard,language),
        row.AcademicCurrent?.division?.name || "--",
        row.student?.casteCategory || "--",
        row.student?.ebcInformation || "--",
        row.student?.minorityInformation || "--",
        row.student?.residentialAddress || "--",
        row.student?.mobileNo || "--",
        row.student?.eligibleForWhichScholarship ||"--"
      ];
      worksheet.addRow(dataRow);
    });

    // Set column widths
    worksheet.columns = headers.map(() => ({ width: 15 }));

    // Generate buffer and download
    const buffer = await workbook.xlsx.writeBuffer();
    const file = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    saveAs(
      file,
      `${schoolInfo[0]?.schoolName || "School"} General_Register.xlsx`
    );
  };
  const handlePrint = () => {
    const printWindow = window.open("", "_blank", "width=1000,height=600");

    if (!printWindow) {
      alert("Please allow popups for printing");
      return;
    }

    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>General Register - ${schoolInfo[0]?.schoolName}</title>
          <style>
            body {
              margin: 0;
              padding: 20px;
              font-family: 'Arial', sans-serif;
              background: white;
            }
            .print-container {
              border: 1px solid #000;
              border-collapse: collapse
              width: 100%;
            }
            .school-header {
              text-align: center;
              margin-bottom: 20px;
              padding-bottom: 15px;
              border-bottom: 2px solid #000;
            }
            .print-table {
              width: 100%;
              border-collapse: collapse;
              font-size: 14px;
              margin-top: 20px;
            }
            .print-table th {
              background-color: #f8f9fa;
              color: #000;
              font-weight: bold;
              padding: 12px 8px;
              border: 2px solid #000;
              text-align: center;
              
            }
            .print-table td {
              padding: 10px 8px;
              border: 1px solid #000;
              text-align: left;
            }
            .print-table tr:nth-child(even) {
              background-color: #f8f9fa;
            }
            h4 {
              margin: 10px 0;
              color: #000;
            }
            h5 {
              margin: 8px 0;
              color: #333;
            }
            p {
              margin: 5px 0;
              color: #555;
            }
            small {
              color: #666;
            }
            @page {
              size: A4;
              margin: 15mm;
            }
            @media print {
              body {
                margin: 0;
                padding: 0;
              }
              .print-table {
                font-size: 12px;
              }
              .print-table th,
              .print-table td {
                padding: 8px 6px;
              }
            }
          </style>
        </head>
        <body>
          <div class="print-container">
            <div class="school-header">
              <h4>${t("generalRegister.heading", "General Register")}</h4>
              <h5>${
                schoolInfo[0]?.schoolName || "School Name Not Available"
              }</h5>
              <p>
              <strong>${t("generalRegister.tehsil", "TEHASIL")}:</strong> ${
      language === "mr"
        ? schoolInfo[0]?.tehsil?.tehsilNameMr ||"--"
        : schoolInfo[0]?.tehsil?.tehsilNameEn ||"--"
    } |
                  <strong>${t(
                    "generalRegister.district",
                    "DISTRICT"
                  )}:</strong> ${
      language === "mr"
        ? schoolInfo[0]?.district?.districtNameMr || "--"
        : schoolInfo[0]?.district?.districtNameEn || "--"
    } |
                  <strong>${t("generalRegister.state", "STATE")}:</strong> ${
      language === "mr"
        ? schoolInfo[0]?.state?.stateNameMr || "--"
        : schoolInfo[0]?.state?.stateNameEn || "--"
    }
              </p>
              <p>
              <strong>${t(
                "generalRegister.pinCode",
                "PIN CODE NO"
              )}:</strong> ${schoolInfo[0]?.pinCode} |
              <strong>${t("generalRegister.medium", "MEDIUM")}:</strong> ${
      schoolInfo[0]?.medium
    } |
              <strong>${t("generalRegister.board", "BOARD")}:</strong> ${
      schoolInfo[0]?.board
    } |
              <strong>${t("generalRegister.division", "DIVISION")}:</strong> ${
      schoolInfo[0]?.boardDivision
    }
              </p>
              <p>
                <strong>${t("generalRegister.indexNo", "INDEX NO")}:</strong> ${
      schoolInfo[0]?.boardIndexNo
    } | 
                <strong>${t("generalRegister.udiseNo", "UDISE NO")}:</strong> ${
      schoolInfo[0]?.udiseNo
    } |
                <strong>${t(
                  "generalRegister.emailId",
                  "E-mail Id"
                )}:</strong> ${schoolInfo[0]?.schoolEmailId}
              </p>
              
            </div>

            <table class="print-table">
              <thead>
                <tr>
                  <th>${t(
                    "generalRegister.columnsGrNumber",
                    "GENERAL REGISTER NO"
                  )}</th>
                  <th>${t(
                    "generalRegister.columnsStudentName",
                    "STUDENT NAME"
                  )} <br/> ${t(
      "generalRegister.columnsStudentId",
      "STUDENT ID"
    )} <br/> ${t("generalRegister.columnsAadhaar", "AADHAAR NUMBER")} </th>
                  <th>${t(
                    "generalRegister.columnsMotherName",
                    "MOTHER'S NAME"
                  )} <br/> ${t(
      "generalRegister.columnsNationality",
      "NATIONALITY"
    )} <br/> ${t("generalRegister.columnsMotherTongue", "MOTHER TONGUE")} </th>
                  <th>${t(
                    "generalRegister.columnsReligion",
                    "RELIGION"
                  )} <br/> ${t(
      "generalRegister.columnsCaste",
      "CASTE"
    )} <br/> ${t("generalRegister.columnsSubCaste", "SUB CASTE")} </th>
                  <th>${t(
                    "generalRegister.columnsAdmissionDate",
                    "ADMISSION DATE"
                  )} </br> ${t("generalRegister.columnsGender", "GENDER")} </th>
                  <th>${t(
                    "generalRegister.columnsBirthPlace",
                    "PLACE OF BIRTH"
                  )}<br/> ${t(
      "generalRegister.columnsBirthState",
      "STATE OF BIRTH"
    )} <br/>${t(
      "generalRegister.columnsPreviousSchoolUdise",
      "PREVIOUS SCHOOL UDISE"
    )} </th>
                  <th>${t(
                    "generalRegister.columnsDobNumber",
                    "DATE OF BIRTH (IN NUMBER)"
                  )} <br/> ${t(
      "generalRegister.columnsCurrentStd",
      "CURRENT YEAR STANDARD"
    )}</th>
                </tr>
              </thead>
              <tbody>
                ${registerData
                  .map(
                    (row, index) => `
                  <tr>
                    <td style="text-align: center;">${index + 1}</td>
                    <td style="text-align: center;"> ${
                      row.student?.surName || "--"
                    } 
                    ${row.student?.fatherName || "--"} 
                    ${row.student?.studentName || "--"} 
                    <br/>
                    ${row.student?.studentId || "--"}
                    <br/> 
                    ${row.student?.adhaarNumber ||"--"} 
                    </td>

                    <td style="text-align: center;">${
                      row.student?.motherName || "--"
                    } <br/> ${row.student?.nationality} <br/> ${
                      row.student.motherTongue
                    }</td>

                    <td style="text-align: center;">${
                      row.student?.religion || "--"
                    } <br/> ${row.student?.caste || "--"} <br/> ${
                      row.student?.subCaste || "--"
                    } </td>

                    <td style="text-align: center;">${
                      formatDate(row.student?.admissionDate) || "--"
                    } <br/> ${row.student?.gender ||"--"}</td>

                    <td style="text-align: center;">${
                      language === "mr"
                        ? row.student?.birthPlace?.birthPlaceNameMr || "--"
                        : row.student?.birthPlace?.birthPlaceNameEn || "--"
                    } <br/>
                    ${
                      language === "mr"
                        ? row.student?.stateOfBirth?.stateNameMr || "--"
                        : row.student?.stateOfBirth?.stateNameEn || "--"
                    }
                    <br/>
                    ${row.student?.lastSchoolUdiseNo}
                    </td>
                    <td style="text-align: center;"> ${
                      formatDate(row.student?.dateOfBirth)
                    } <br/> ${row.student?.dateOfBirthInWord} <br/> ${
                      convertStandard(row.AcademicCurrent?.standard?.standard)
                    }</td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>

          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() {
                window.close();
              }, 500);
            };
          </script>
        </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(printContent);
    printWindow.document.close();
  };

  return (
    <Container fluid className="py-4">
      
      {/* Print Button */}
      <div className="mb-4 d-flex justify-content-end gap-2">
        <Button
          variant="success"
          className="d-flex align-items-center gap-2"
          onClick={handleExcelDownload}
        >
          Download Excel
        </Button>

        <Button
          variant="primary"
          onClick={handlePrint}
          className="d-flex align-items-center gap-2"
        >
          <Printer size={18} />
          Print Register
        </Button>

        <Button
          variant="outline-danger"
          className="d-flex align-items-center gap-2"
          onClick={handleClose}
        >
          <X size={18} />
        </Button>
      </div>

      {/* Main Content - Visible on screen */}
      <div className="bg-white shadow-sm">
        {/* Header */}
        <div className="border border-dark">
          <div className="text-center py-2 bg-light border-bottom border-dark">
            <h4 className="fw-bold mb-0">
              {t("generalRegister.heading", "General Register")}
            </h4>
          </div>

          {/* School Information */}
          <Row className="border-bottom border-dark g-0">
            <Col xs={6} className="border-end border-dark p-2">
              <small>
                <strong>
                  {t("generalRegister.schoolName", "NAME OF THE SCHOOL")}:
                </strong>{" "}
                {schoolInfo[0]?.schoolName ||"--"}
              </small>
            </Col>
            <Col xs={2} className="border-end border-dark p-2">
              <small>
                <strong>{t("generalRegister.tehsil", "TAHASIL")}:</strong>{" "}
                {language === "mr"
                  ? schoolInfo[0]?.tehsil?.tehsilNameMr ||"--"
                  : schoolInfo[0]?.tehsil?.tehsilNameEn ||"--"}
              </small>
            </Col>
            <Col xs={2} className="border-end border-dark p-2">
              <small>
                <strong>{t("generalRegister.district", "DISTRICT")}:</strong>{" "}
                {language === "mr"
                  ? schoolInfo[0]?.district?.districtNameMr || "--"
                  : schoolInfo[0]?.district?.districtNameEn || "--"}
              </small>
            </Col>
            <Col xs={2} className="p-2">
              <small>
                <strong>{t("generalRegister.state", "STATE")}:</strong>{" "}
                {language === "mr"
                  ? schoolInfo[0]?.state?.stateNameMr || "--"
                  : schoolInfo[0]?.state?.stateNameEn || "--"}
              </small>
            </Col>
          </Row>

          <Row className="border-bottom border-dark g-0">
            <Col xs={3} className="border-end border-dark p-2">
              <small>
                <strong>{t("generalRegister.pinCode", "PIN CODE NO")}:</strong>{" "}
                {schoolInfo[0]?.pinCode}
              </small>
            </Col>
            <Col xs={3} className="border-end border-dark p-2">
              <small>
                <strong>{t("generalRegister.medium", "MEDIUM")}:</strong>{" "}
                {schoolInfo[0]?.medium}
              </small>
            </Col>
            <Col xs={3} className="border-end border-dark p-2">
              <small>
                <strong>{t("generalRegister.board", "BOARD")}:</strong>{" "}
                {schoolInfo[0]?.board}
              </small>
            </Col>
            <Col xs={3} className="p-2">
              <small>
                <strong>{t("generalRegister.division", "DIVISION")}:</strong>{" "}
                {schoolInfo[0]?.boardDivision}
              </small>
            </Col>
          </Row>

          <Row className="border-bottom border-dark g-0">
            <Col xs={4} className="border-end border-dark p-2">
              <small>
                <strong>{t("generalRegister.indexNo", "INDEX NO")}:</strong>{" "}
                {schoolInfo[0]?.boardIndexNo}
              </small>
            </Col>
            <Col xs={4} className="border-end border-dark p-2">
              <small>
                <strong>{t("generalRegister.udiseNo", "UDISE NO")}:</strong>{" "}
                {schoolInfo[0]?.udiseNo}{" "}
              </small>
            </Col>
            <Col xs={4} className="p-2">
              <small>
                <strong>{t("generalRegister.emailId", "E-mail Id")}:</strong>{" "}
                {schoolInfo[0]?.schoolEmailId}
              </small>
            </Col>
          </Row>
        </div>

        {/* Main Table */}
        <div className="table-responsive mt-3">
          {loading ? (
            <div className="text-center py-5">
              <Spinner animation="border" variant="primary" />
              <p className="mt-3">
                {t(
                  "generalRegister.loadingMessage",
                  "Loading register data..."
                )}
              </p>
            </div>
          ) : registerData.length === 0 ? (
            <div className="text-center py-5 text-muted">
              <p>{t("generalRegister.noRecords", "No records found")}</p>
            </div>
          ) : (
            <Table
              bordered
              hover
              className="print-table"
              style={{ fontSize: "11px" }}
            >
              <thead className="table-dark">
                <tr className="text-center align-middle">
                  <th style={{ minWidth: "40px" }}>
                    {t(
                      "generalRegister.columnsGrNumber",
                      "GENERAL REGISTER NO"
                    )}
                  </th>
                  <th style={{ minWidth: "60px" }}>
                    {t("generalRegister.columnsAparId", "APPAR ID")}
                  </th>
                  <th style={{ minWidth: "70px" }}>
                    {t("generalRegister.columnsStudentId", "STUDENT ID")}
                  </th>
                  <th style={{ minWidth: "70px" }}>
                    {t("generalRegister.columnsAadhaar", "AADHAAR NUMBER")}
                  </th>
                  <th style={{ minWidth: "70px" }}>
                    {t("generalRegister.columnsGender", "GENDER")}
                  </th>
                  <th style={{ minWidth: "90px" }}>
                    {t("generalRegister.columnsStudentName", "STUDENT NAME")}
                  </th>
                  <th style={{ minWidth: "50px" }}>
                    {t("generalRegister.columnsMotherName", "MOTHER'S NAME")}
                  </th>
                  <th style={{ minWidth: "50px" }}>
                    {t("generalRegister.columnsNationality", "NATIONALITY")}
                  </th>
                  <th style={{ minWidth: "60px" }}>
                    {t("generalRegister.columnsMotherTongue", "MOTHER TONGUE")}
                  </th>
                  <th style={{ minWidth: "60px" }}>
                    {t("generalRegister.columnsReligion", "RELIGION")}
                  </th>
                  <th style={{ minWidth: "50px" }}>
                    {t("generalRegister.columnsCaste", "CASTE")}
                  </th>
                  <th style={{ minWidth: "60px" }}>
                    {t("generalRegister.columnsSubCaste", "SUB CASTE")}
                  </th>
                  <th style={{ minWidth: "50px" }}>
                    {t("generalRegister.columnsBirthPlace", "PLACE OF BIRTH")}
                  </th>
                  <th style={{ minWidth: "60" }}>
                    {t(
                      "generalRegister.columnsBirthTehsil",
                      "TAHASIL OF BIRTH"
                    )}
                  </th>
                  <th style={{ minWidth: "50" }}>
                    {t(
                      "generalRegister.columnsBirthDistrict",
                      "DISTRICT OF BIRTH"
                    )}
                  </th>
                  <th style={{ minWidth: "50px" }}>
                    {t(
                      "generalRegister.columnsDobNumber",
                      "DATE OF BIRTH (IN NUMBER)"
                    )}
                  </th>
                  <th style={{ minWidth: "60px" }}>
                    {t(
                      "generalRegister.columnsDobWords",
                      "DATE OF BIRTH (IN WORDS)"
                    )}
                  </th>
                  <th style={{ minWidth: "50px" }}>
                    {t(
                      "generalRegister.columnsPreviousSchoolUdise",
                      "PREVIOUS SCHOOL UDISE"
                    )}
                  </th>
                  <th style={{ minWidth: "50px" }}>
                    {t(
                      "generalRegister.columnsAdmissionDate",
                      "ADMISSION DATE"
                    )}
                  </th>
                  <th style={{ minWidth: "50px" }}>
                    {t(
                      "generalRegister.columnsAdmittedStdClass",
                      "IN WHICH STANDARD AND CLASS ADMITTED"
                    )}
                  </th>
                  <th style={{ minWidth: "50px" }}>
                    {t("generalRegister.columnsProgress", "PROGRESS")}
                  </th>
                  <th style={{ minWidth: "50px" }}>
                    {t("generalRegister.columnsBehaviour", "BEHAVIOR")}
                  </th>
                  <th style={{ minWidth: "50px" }}>
                    {t(
                      "generalRegister.columnsDateLeaving",
                      "DATE OF LEAVING SCHOOL"
                    )}
                  </th>
                  <th style={{ minWidth: "50px" }}>
                    {t(
                      "generalRegister.columnsStdSinceWhen",
                      "IN WHICH STANDARD AND SINCE WHEN WAS HE STUDYING"
                    )}
                  </th>
                  <th style={{ minWidth: "50px" }}>
                    {t(
                      "generalRegister.columnsReasonLeaving",
                      "REASON OF LEAVING SCHOOL"
                    )}
                  </th>
                  <th style={{ minWidth: "50px" }}>
                    {t("generalRegister.columnsRemark", "REMARK")}
                  </th>
                  <th style={{ minWidth: "50px" }}>
                    {t(
                      "generalRegister.columnsLcNumberDate",
                      "L.C. NUMBER AND DATE"
                    )}
                  </th>
                  <th style={{ minWidth: "50px" }}>
                    {t("generalRegister.columnsOtherRemarks", "OTHER REMARKS")}
                  </th>
                  <th style={{ minWidth: "50px" }}>
                    {t(
                      "generalRegister.columnsCurrentStd",
                      "CURRENT YEAR STANDARD"
                    )}
                  </th>
                  <th style={{ minWidth: "50px" }}>
                    {t(
                      "generalRegister.columnsCurrentDiv",
                      "CURRENT YEAR DIVISION"
                    )}
                  </th>
                  <th style={{ minWidth: "50px" }}>
                    {t(
                      "generalRegister.columnsCasteCategory",
                      "CASTE CATEGORY"
                    )}
                  </th>
                  <th style={{ minWidth: "50px" }}>
                    {t("generalRegister.columnsEbc", "EBC INFORMATION")}
                  </th>
                  <th style={{ minWidth: "50px" }}>
                    {t(
                      "generalRegister.columnsMinority",
                      "MINORITY INFORMATION"
                    )}
                  </th>
                  <th style={{ minWidth: "50px" }}>
                    {t("generalRegister.columnsAddress", "RESIDENTIAL ADDRESS")}
                  </th>
                  <th style={{ minWidth: "50px" }}>
                    {t("generalRegister.columnsMobile", "MOBILE NO")}
                  </th>
                  <th style={{ minWidth: "50px" }}>
                    {t(
                      "generalRegister.columnsScholarship",
                      "ELIGIBLE FOR WHICH SCHOLARSHIP"
                    )}
                  </th>
                </tr>
              </thead>
              <tbody>
                {registerData.map((row, index) => (
                  <tr key={index} className="align-middle">
                    <td>{index + 1}</td>
                    <td>{row.student?.apparId || "--"}</td>
                    <td>{row.student?.studentId || "--"}</td>
                    <td>{row.student?.adhaarNumber || "--"}</td>
                    <td className="text-center">
                      {row.student?.gender || "--"}
                    </td>
                    <td>
                      {row.student?.surName || "--"}{" "}
                      {row.student?.studentName || "--"}{" "}
                      {row.student?.fatherName || "--"}
                    </td>
                    <td>{row.student?.motherName || "--"}</td>
                    <td>{row.student?.nationality || "--"}</td>
                    <td>{row.student?.motherTongue || "--"}</td>
                    <td>{row.student?.religion || "--"}</td>
                    <td>{row.student?.caste || "--"}</td>
                    <td>{row.student?.subCaste || "--"}</td>
                    <td>
                      {language === "mr"
                        ? row.student?.birthPlace?.birthPlaceNameMr || "--"
                        : row.student?.birthPlace?.birthPlaceNameEn || "--"}
                    </td>
                    <td>
                      {language === "mr"
                        ? row.student?.tehasilOfBirth?.tehsilNameMr || "--"
                        : row.student?.tehasilOfBirth?.tehsilNameEn || "--"}
                    </td>
                    <td>
                      {language === "mr"
                        ? row.student?.districtOfBirth?.districtNameMr || "--"
                        : row.student?.districtOfBirth?.districtNameEn || "--"}
                    </td>
                    <td className="text-center">
                      {formatDate(row.student?.dateOfBirth || "--")}
                    </td>
                    <td>{row.student?.dateOfBirthInWord || "--"}</td>
                    <td>{row.student?.lastSchoolUdiseNo || "--"}</td>
                    <td>{formatDate(row.student?.admissionDate || "--")}</td>
                    <td>
                      {convertStandard(row.student?.whichStandardAdmitted?.standard,language)}
                    </td>
                    <td>{row.leavingInfo?.progress || "--"}</td>
                    <td>{row.leavingInfo?.behavior || "--"}</td>
                    <td>{formatDate(row.leavingInfo?.dateOfLeavingSchool)}</td>
                    <td>
                      {convertStandard(row.student?.whichStandardAdmitted?.standard,language)} <br/> {formatDate(row.student?.admissionDate || "--")}
                    </td>
                    <td>{row.leavingInfo?.reasonOfLeavingSchool || "--"}</td>
                    <td>{row.leavingInfo?.remark || "--"}</td>
                    <td>{row.leavingInfo?.id || "--"} <br/> {language==="mr" ?"दिनांक" :"Date"} {formatDate(row.leavingInfo?.lcDate)}</td>
                    <td>{row.leavingInfo?.otherRemark || "--"}</td>
                    <td>{convertStandard(row.AcademicCurrent?.standard.standard,language)}</td>
                    {/*current year standadrd  */}
                    <td>{row.AcademicCurrent?.division?.name || "--"}</td>
                    {/* current year div */}
                    <td>{row.student?.casteCategory || "--"}</td>
                    <td>{row.student?.ebcInformation || "--"}</td>
                    <td>{row.student?.minorityInformation || "--"}</td>
                    <td>{row.student?.residentialAddress || "--"}</td>
                    <td>{row.student?.mobileNo || "--"}</td>
                    <td>{row.student?.eligibleForWhichScholarship || "--"}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </div>
      </div>
    </Container>
  );
};

export default GeneralRegisterPage;
