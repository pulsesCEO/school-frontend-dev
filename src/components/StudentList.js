import React, { useEffect, useState } from "react";
import { BiSearch, BiUserCheck } from "react-icons/bi";
import { FaChalkboardTeacher, FaUserGraduate } from "react-icons/fa";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import apiService from "../services/api.service";
import Next from "./Next";
import { encodeId } from "../utils/idEncoder";
import { useLanguage } from "../services/LanguageContext";

function StudentList() {
  const [surName, setSurName] = useState("");
  const [studentName, setStudentName] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [motherName, setMotherName] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const udise = jwtDecode(sessionStorage.getItem("token"))?.udiseNo;
  const [teacherId, setTeacherId] = useState("");
  const [teachers, setTeachers] = useState([]);
  const [showSearchForm, setShowSearchForm] = useState(false);

  const navigate = useNavigate();

  const fetchStudents = (searchParams = {}) => {
    if (!teacherId) {
      return;
    }

    setLoading(true);
    const params = { udise, ...searchParams };

    axios
      .get(`${apiService.url}student/byclass/${teacherId}`, {
        headers: {
          Authorization: `Bearer ${sessionStorage.getItem("token")}`,
        },
      })
      .then((response) => {
        setResults(response.data);
        setLoading(false);
        console.log(response.data);
      })
      .catch((error) => {
        console.error("Error fetching students", error);
        setLoading(false);
      });
  };

  useEffect(() => {
    if (teacherId) {
      fetchStudents();
    }
  }, [teacherId]);

  useEffect(() => {
    apiService.getbyid("staff/getbyudise/", udise).then((response) => {
      const allStaff = response.data;
      const onlyTeachers = allStaff.filter(
        (staff) =>
          staff.role.toLowerCase() === "teacher" &&
          staff.status.toLowerCase() !== "left"
      );
      setTeachers(onlyTeachers);
      console.log(onlyTeachers);
    });
  }, [udise]);

  const { t } = useLanguage();

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (!teacherId) return;

      const hasSearch =
        surName.trim() ||
        studentName.trim() ||
        fatherName.trim() ||
        motherName.trim();

      const params = {};
      if (surName.trim()) params.surName = surName.trim();
      if (studentName.trim()) params.studentName = studentName.trim();
      if (fatherName.trim()) params.fatherName = fatherName.trim();
      if (motherName.trim()) params.motherName = motherName.trim();

      if (hasSearch) {
        fetchStudents(params);
      }
    }, 500);

    return () => clearTimeout(timeout);
  }, [surName, studentName, fatherName, motherName, teacherId]);

  useEffect(() => {
    if (studentName || surName || fatherName || motherName) {
      const filteredResults = results.filter((student) => {
        return (
          student.studentName
            ?.toLowerCase()
            .includes(studentName.toLowerCase()) ||
          student.surName?.toLowerCase().includes(surName.toLowerCase()) ||
          student.fatherName
            ?.toLowerCase()
            .includes(fatherName.toLowerCase()) ||
          student.motherName?.toLowerCase().includes(motherName.toLowerCase())
        );
      });
      setSuggestions(filteredResults);
    } else {
      setSuggestions([]);
    }
  }, [studentName, surName, fatherName, motherName, results]);

  const handleClick = (id) => {
    navigate(`/clerk/reports/${encodeId(id)}`);
  };

  const viewInfo = (id) => {
    navigate(`/clerk/singlestudentinfo/${encodeId(id)}`);
  };

  const toggleSearchForm = () => {
    setShowSearchForm(!showSearchForm);
  };

  return (
    <div className="container py-4">
      <div className="row justify-content-center">
        <div className="col-12 col-lg-10">
          <div className="text-center mb-4">
            <div className="p-4 bg-white rounded shadow position-relative">
              <div className="position-absolute top-0 end-0 m-2">
                <Next
                  classname={"btn bg-danger text-white btn-sm"}
                  path={"/clerk/student"}
                  placeholder={"X"}
                ></Next>
              </div>
              <h2
                className="fw-bold text-dark mb-0"
                style={{ fontSize: "2rem" }}
              >
                <FaUserGraduate className="me-2 text-primary" />
                {t("studentlist.list", "List/Report of all students")}
              </h2>
            </div>
          </div>

          <div
            className="card border-0 rounded shadow-sm mb-4"
            style={{
              background: "linear-gradient(to right, #f9f9f9, #f3f6fd)",
            }}
          >
            <div className="card-body p-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="card-title text-dark d-flex align-items-center mb-0">
                  <FaChalkboardTeacher
                    className="me-2 text-primary"
                    size={20}
                  />
                  {t("studentlist.chooseteacher", "Choose teacher")}
                </h5>
                {teacherId && (
                  <button
                    className="btn btn-sm btn-outline-primary"
                    onClick={toggleSearchForm}
                  >
                    {showSearchForm
                      ? t("studentlist.hideform", "Hide search form")
                      : t("studentlist.moreoption", "More search options")}
                  </button>
                )}
              </div>

              <div className="row">
                <div className="col-md-8 col-lg-6 mx-auto">
                  <div className="select-container position-relative">
                    <select
                      className="form-select form-select-lg py-3 shadow-sm bg-white"
                      value={teacherId}
                      onChange={(e) => setTeacherId(e.target.value)}
                      style={{
                        borderLeft: "4px solid #4361ee",
                        fontSize: "1rem",
                      }}
                    >
                      <option value="">
                        {t("studentlist.chooseteacher", "-- Choose teacher --")}
                      </option>
                      {teachers.map((teacher) => (
                        <option key={teacher.id} value={teacher.id}>
                          {teacher.fname} {teacher.fathername} {teacher.lname}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {showSearchForm && teacherId && (
                <div className="mt-4 pt-3 border-top">
                  <h6 className="mb-3 text-primary">
                    {t("studentlist.findstudent", "Find students")}
                  </h6>
                  <div className="row">
                    <div className="col-md-3 mb-3">
                      <label className="form-label small mb-1">
                        {t("studentlist.studentName", "Student name")}
                      </label>
                      <input
                        value={studentName}
                        onChange={(e) => setStudentName(e.target.value)}
                        className="form-control shadow-sm"
                        placeholder={t(
                          "studentlist.studentName",
                          "Student name"
                        )}
                      />
                    </div>
                    <div className="col-md-3 mb-3">
                      <label className="form-label small mb-1">
                        {t("studentlist.lasttName", "last name")}
                      </label>
                      <input
                        value={surName}
                        onChange={(e) => setSurName(e.target.value)}
                        className="form-control shadow-sm"
                        placeholder={t("studentlist.lasttName", "last name")}
                      />
                    </div>
                    <div className="col-md-3 mb-3">
                      <label className="form-label small mb-1">
                        {t("studentlist.fathertName", "Father's name")}
                      </label>
                      <input
                        value={fatherName}
                        onChange={(e) => setFatherName(e.target.value)}
                        className="form-control shadow-sm"
                        placeholder={t(
                          "studentlist.fathertName",
                          "Father's name"
                        )}
                      />
                    </div>
                    <div className="col-md-3 mb-3">
                      <label className="form-label small mb-1">
                        {t("studentlist.mothertName", "Mother's name")}
                      </label>
                      <input
                        value={motherName}
                        onChange={(e) => setMotherName(e.target.value)}
                        className="form-control shadow-sm"
                        placeholder={t(
                          "studentlist.mothertName",
                          "Mother's name"
                        )}
                      />
                    </div>
                  </div>
                  <div className="text-end">
                    <button
                      onClick={() => {
                        const params = {};
                        if (surName.trim()) params.surName = surName.trim();
                        if (studentName.trim())
                          params.studentName = studentName.trim();
                        if (fatherName.trim())
                          params.fatherName = fatherName.trim();
                        if (motherName.trim())
                          params.motherName = motherName.trim();
                        fetchStudents(params);
                      }}
                      className="btn btn-primary px-4"
                      disabled={loading}
                    >
                      <BiSearch className="me-2" />{" "}
                      {t("studentlist.search", "Search")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {!teacherId && (
            <div className="text-center py-5 my-4 bg-light rounded shadow-sm">
              <FaChalkboardTeacher size={50} className="text-secondary mb-3" />
              <h4>
                {t(
                  "studentlist.pleaseSelect",
                  "Please select a teacher to start."
                )}
              </h4>
              <p className="text-muted">
                {t(
                  "studentlist.dropdown",
                  "Select a teacher from the dropdown above to see a list of students."
                )}
                .
              </p>
            </div>
          )}

          {teacherId && loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
              <p className="mt-3 text-muted">
                {t("studentlist.load", "Loading student list...")}
              </p>
            </div>
          ) : (
            teacherId && (
              <div className="card border-0 rounded shadow">
                <div className="card-header bg-primary text-white p-3">
                  <div className="d-flex justify-content-between align-items-center">
                    <h3 className="mb-0 fw-bold fs-5 d-flex align-items-center">
                      <BiUserCheck className="me-2" size={22} />
                      {t("studentlist.studlist", "List of students")}
                    </h3>
                    <span className="badge bg-light text-primary rounded-pill">
                      {results.length} {t("studentlist.student", "Student")}
                    </span>
                  </div>
                </div>
                <div className="card-body p-0">
                  {results.length > 0 ? (
                    <div className="table-responsive">
                      <table className="table table-hover table-striped mb-0">
                        <thead className="bg-light">
                          <tr>
                            <th className="py-3" width="25%">
                              {t("studentlist.studentName", "Student name")}
                            </th>
                            <th className="py-3" width="20%">
                              {t("studentlist.fathertName", "Father's name")}
                            </th>
                            <th className="py-3" width="15%">
                              {t("studentlist.lasttName", "last name")}
                            </th>
                            <th className="py-3" width="20%">
                              {t("studentlist.mothertName", "Mother's name")}
                            </th>
                            <th className="py-3 text-center" width="20%">
                              {t("studentlist.action", "Action")}
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {results.map((student) => (
                            <tr key={student.id}>
                              <td className="align-middle">
                                {student.studentName}
                              </td>
                              <td className="align-middle">
                                {student.fatherName}
                              </td>
                              <td className="align-middle">
                                {student.surName}
                              </td>
                              <td className="align-middle">
                                {student.motherName}
                              </td>
                              <td className="text-center">
                                <button
                                  className="btn btn-sm btn-outline-primary me-2"
                                  onClick={() => handleClick(student.id)}
                                >
                                  {t("studentlist.report", "Report")}
                                </button>
                                <button
                                  className="btn btn-sm btn-outline-secondary"
                                  onClick={() => viewInfo(student.id)}
                                >
                                  {t(
                                    "studentlist.viewinfo",
                                    "View information"
                                  )}
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-center py-5 text-muted">
                      <img
                        src="/api/placeholder/120/120"
                        alt="No students"
                        className="mb-3"
                      />
                      <h5>{t("studentlist.notfound", "No students found.")}</h5>
                      <p className="text-muted">
                        {t(
                          "studentlist.noregister",
                          "There are no students registered for this teacher or change the search criteria."
                        )}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}

export default StudentList;
