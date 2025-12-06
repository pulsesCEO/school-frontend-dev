import React, { useState, useEffect } from "react";
import {
  Form,
  Row,
  Col,
  Table,
  Spinner,
  Card,
  Button,
  Badge,
} from "react-bootstrap";
import apiService from "../services/api.service";
import { jwtDecode } from "jwt-decode";
import { encodeId } from "../utils/idEncoder";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "../services/LanguageContext";

const SearchStudentsReportPage = () => {
  const [allStudents, setAllStudents] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [udiseNo, setUdiseNo] = useState(null);
  const [hasSearched, setHasSearched] = useState(false);
  const navigate = useNavigate();

  const { t } = useLanguage();

  const [filters, setFilters] = useState({
    registerNumber: "",
    studentName: "",
    fatherName: "",
    surName: "",
    motherName: "",
  });

  // Get udise from token
  useEffect(() => {
    const decoded = jwtDecode(sessionStorage.getItem("token"));
    setUdiseNo(decoded?.udiseNo);
  }, []);

  useEffect(() => {
    if (udiseNo) fetchAllStudents();
  }, [udiseNo]);

  const fetchAllStudents = async () => {
    try {
      const response = await apiService.getdata(`student/byudise/${udiseNo}`);
      setAllStudents(response.data || []);
      // Don't set filteredStudents initially - wait for search
    } catch (error) {
      console.error("Error loading students:", error);
    }
    setLoading(false);
  };

  // Filtering Logic
  useEffect(() => {
    let results = allStudents;

    const match = (value, search) => {
      if (!search.trim()) return true;
      return value?.toString().toLowerCase().includes(search.toLowerCase());
    };

    // Check if any filter has value
    const hasActiveFilters = Object.values(filters).some(
      (filter) => filter.trim() !== ""
    );

    if (hasActiveFilters) {
      results = results.filter(
        (stu) =>
          match(stu.registerNumber, filters.registerNumber) &&
          match(stu.studentName, filters.studentName) &&
          match(stu.fatherName, filters.fatherName) &&
          match(stu.surName, filters.surName) &&
          match(stu.motherName, filters.motherName)
      );
      setHasSearched(true);
    } else {
      // If no filters are active, don't show any results
      results = [];
      setHasSearched(false);
    }

    setFilteredStudents(results);
  }, [filters, allStudents]);

  const handleClick = (id) => {
    navigate(`/clerk/reports/${encodeId(id)}`);
  };

  const handleChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const clearFilters = () => {
    setFilters({
      registerNumber: "",
      studentName: "",
      fatherName: "",
      surName: "",
      motherName: "",
    });
    setHasSearched(false);
  };

  // Check if we should show the table
  const showTable = hasSearched && filteredStudents.length > 0;

  return (
    <div className="container-fluid py-4">
      {/* Header Section */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold text-primary mb-1">
            {/* Student Search & Reports{" "} */}
            {t("studentSearchReports.pageTitle", "Student Search & Reports")}
          </h2>
          <p className="text-muted mb-0">
            {/* Search and filter students for generating reports */}
            {t(
              "studentSearchReports.pageSubtitle",
              "Search and filter students for generating reports"
            )}
          </p>
        </div>
      </div>

      {/* Filters Card */}
      <Card className="shadow-sm border-0 mb-4">
        <Card.Header className="bg-primary text-white py-3">
          <div className="d-flex justify-content-between align-items-center">
            <h5 className="mb-0">
              <i className="bi bi-funnel me-2"></i>
              {t("studentSearchReports.filtersHeading", "Search Filters")}
            </h5>
            <Button
              variant="outline-light"
              size="sm"
              onClick={clearFilters}
              className="d-flex align-items-center"
            >
              <i className="bi bi-arrow-clockwise me-1"></i>{" "}
              {t("studentSearchReports.filtersClear", "Clear")}
            </Button>
          </div>
        </Card.Header>
        <Card.Body className="p-4">
          <Row className="g-3">
            <Col md={6} lg={3}>
              <Form.Group>
                <Form.Label className="fw-semibold text-secondary">
                  <i className="bi bi-person-badge me-1"></i>
                  {t(
                    "studentSearchReports.filtersRegisterNumberLabel",
                    "Register Number"
                  )}
                </Form.Label>
                <Form.Control
                  type="text"
                  name="registerNumber"
                  value={filters.registerNumber}
                  onChange={handleChange}
                  placeholder={t(
                    "studentSearchReports.filtersRegisterNumberPlaceholder",
                    "Enter register number..."
                  )}
                  className="border-0 shadow-sm"
                />
              </Form.Group>
            </Col>

            <Col md={6} lg={3}>
              <Form.Group>
                <Form.Label className="fw-semibold text-secondary">
                  <i className="bi bi-person me-1"></i>
                  {t(
                    "studentSearchReports.filtersStudentNameLabel",
                    "Student Name"
                  )}
                </Form.Label>
                <Form.Control
                  type="text"
                  name="studentName"
                  value={filters.studentName}
                  onChange={handleChange}
                  placeholder={t(
                    "studentSearchReports.filtersStudentNamePlaceholder",
                    "Enter student name..."
                  )}
                  className="border-0 shadow-sm"
                />
              </Form.Group>
            </Col>

            <Col md={6} lg={3}>
              <Form.Group>
                <Form.Label className="fw-semibold text-secondary">
                  <i className="bi bi-gender-male me-1"></i>
                  {t(
                    "studentSearchReports.filtersfatherNameLabel",
                    "Father Name"
                  )}
                </Form.Label>
                <Form.Control
                  type="text"
                  name="fatherName"
                  value={filters.fatherName}
                  onChange={handleChange}
                  placeholder={t(
                    "studentSearchReports.filtersfatherNamePlaceholder",
                    "Enter father name..."
                  )}
                  className="border-0 shadow-sm"
                />
              </Form.Group>
            </Col>

            <Col md={6} lg={3}>
              <Form.Group>
                <Form.Label className="fw-semibold text-secondary">
                  <i className="bi bi-person me-1"></i>
                  {t("studentSearchReports.filtersSurNameLabel", "Surname")}
                </Form.Label>
                <Form.Control
                  type="text"
                  name="surName"
                  value={filters.surName}
                  onChange={handleChange}
                  placeholder={t(
                    "studentSearchReports.filtersSurNamePlaceholder",
                    "Enter surname..."
                  )}
                  className="border-0 shadow-sm"
                />
              </Form.Group>
            </Col>

            <Col md={6} lg={3}>
              <Form.Group>
                <Form.Label className="fw-semibold text-secondary">
                  <i className="bi bi-gender-female me-1"></i>
                  {t(
                    "studentSearchReports.filtersMotherNameLabel",
                    "Mother Name"
                  )}
                </Form.Label>
                <Form.Control
                  type="text"
                  name="motherName"
                  value={filters.motherName}
                  onChange={handleChange}
                  placeholder={t(
                    "studentSearchReports.filtersMotherNamePlaceholder",
                    "Enter mother name..."
                  )}
                  className="border-0 shadow-sm"
                />
              </Form.Group>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Results Section - Only show when there are search results */}
      {showTable && (
        <Card className="shadow-sm border-0">
          <Card.Header className="bg-light py-3">
            <div className="d-flex justify-content-between align-items-center">
              <h5 className="mb-0 text-dark">
                <i className="bi bi-list-ul me-2"></i>
                {t("studentSearchReports.resultsHeading", "Search Results")}
              </h5>
              <Badge bg="primary" className="fs-6">
                {filteredStudents.length}{" "}
                {filteredStudents.length === 1
                  ? t("studentSearchReports.singleStudent", "Student")
                  : t("studentSearchReports.multipleStudents", "Students")}
              </Badge>
            </div>
          </Card.Header>
          <Card.Body className="p-0">
            <div className="table-responsive">
              <Table hover className="mb-0">
                <thead className="table-dark">
                  <tr>
                    <th className="ps-4">
                      {t("studentSearchReports.resultsTableSerial", "Sr. No.")}
                    </th>
                    <th>
                      {t(
                        "studentSearchReports.resultsTableRegisterNo",
                        "Register No."
                      )}
                    </th>
                    <th>
                      {t(
                        "studentSearchReports.resultsTableStudentName",
                        "Student Name"
                      )}
                    </th>
                    <th>
                      {t(
                        "studentSearchReports.resultsTableFatherName",
                        "Father Name"
                      )}
                    </th>
                    <th>
                      {t("studentSearchReports.resultsTableSurName", "Surname")}
                    </th>
                    <th>
                      {t(
                        "studentSearchReports.resultsTableMotherName",
                        "Mother Name"
                      )}
                    </th>
                    <th className="text-center">
                      {t("studentSearchReports.resultsTableActions", "Actions")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((stu, index) => (
                    <tr key={stu.id} className="align-middle">
                      <td className="ps-4 fw-semibold text-secondary">
                        {index + 1}
                      </td>
                      <td>
                        <Badge
                          bg="outline-primary"
                          text="dark"
                          className="fw-normal"
                        >
                          {stu.registerNumber}
                        </Badge>
                      </td>
                      <td className="fw-semibold">{stu.studentName}</td>
                      <td>{stu.fatherName}</td>
                      <td>{stu.surName}</td>
                      <td>{stu.motherName}</td>
                      <td className="text-center">
                        <Button
                          variant="outline-primary"
                          size="sm"
                          className="me-1"
                          title={t(
                            "studentSearchReports.resultsBtnGenerateReport",
                            "Generate Report"
                          )}
                          onClick={() => handleClick(stu.id)}
                        >
                          {/* <i className="bi bi-file-earmark-text"></i> */}
                          {t(
                            "studentSearchReports.resultsBtnReports",
                            "Reports"
                          )}
                        </Button>
                        {/* <Button
                          variant="outline-info"
                          size="sm"
                          title="View Details"
                        >
                          <i className="bi bi-eye"></i>
                        </Button> */}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </Card.Body>
        </Card>
      )}

      {/* Empty State Messages */}
      {loading ? (
        <Card className="shadow-sm border-0">
          <Card.Body className="text-center py-5">
            <Spinner
              animation="border"
              variant="primary"
              className="mb-3"
              style={{ width: "3rem", height: "3rem" }}
            />
            <p className="text-muted fs-5">
              {t(
                "studentSearchReports.loadingMessage",
                "Loading students data..."
              )}
            </p>
          </Card.Body>
        </Card>
      ) : hasSearched && filteredStudents.length === 0 ? (
        <Card className="shadow-sm border-0">
          <Card.Body className="text-center py-5">
            <i className="bi bi-search display-1 text-muted"></i>
            <h4 className="text-muted mt-3">
              {t(
                "studentSearchReports.noStudentsFoundHeading",
                "No students found"
              )}
            </h4>
            <p className="text-muted">
              {t(
                "studentSearchReports.noStudentsFoundSubtext",
                "Try adjusting your search filters"
              )}
            </p>
          </Card.Body>
        </Card>
      ) : (
        !hasSearched && (
          <Card className="shadow-sm border-0">
            <Card.Body className="text-center py-5">
              <i className="bi bi-funnel display-1 text-muted"></i>
              <h4 className="text-muted mt-3">
                {t(
                  "studentSearchReports.startSearchingHeading",
                  "Start searching for students"
                )}
              </h4>
              <p className="text-muted">
                {t(
                  "studentSearchReports.startSearchingSubtext",
                  "Use the filters above to search for students"
                )}
              </p>
            </Card.Body>
          </Card>
        )
      )}
    </div>
  );
};

export default SearchStudentsReportPage;
