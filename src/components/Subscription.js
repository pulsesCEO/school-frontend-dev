import React, { useEffect, useState } from "react";
import {
  Button,
  Card,
  Col,
  Container,
  Form,
  Row,
  Badge,
  Spinner,
  ListGroup,
} from "react-bootstrap";
import {
  FaCalendarAlt,
  FaSchool,
  FaRegClock,
  FaTimes,
  FaArrowRight,
  FaPlus,
  FaTrash,
  FaCheck,
} from "react-icons/fa";
import apiService from "../services/api.service";
import { format, addYears, subDays } from "date-fns";
import Swal from "sweetalert2";
import { useNavigate } from "react-router-dom";
import Next from "./Next";

const Subscription = () => {
  const [schools, setSchools] = useState([]);
  const [errors, setErrors] = useState({});
  const [isExpired, setIsExpired] = useState(false);
  const [flag, setFlag] = useState("");
  const [buttonText, setButtonText] = useState("मंजूर करा");
  const [isLoading, setIsLoading] = useState(false);
  const [modules, setModules] = useState([]);
  const [selectedModules, setSelectedModules] = useState([]);
  const [activeModules, setActiveModules] = useState([]);
  const navigate = useNavigate();
  const [languages, setLanguages] = useState([
    { code: "en", name: "English" },
    { code: "mr", name: "मराठी" },
  ]);

  const fetchSchools = async () => {
    setIsLoading(true);
    try {
      const response = await apiService.getdata("school/");
      if (Array.isArray(response.data)) {
        setSchools(response.data);
      }
      if (response.data.length === 0) {
        console.warn("No data found");
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      Swal.fire({
        title: "Error!",
        text: "शाळांची माहिती लोड करताना त्रुटी आली",
        icon: "error",
        confirmButtonText: "ठीक आहे",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchModules = async () => {
    setIsLoading(true);
    try {
      const response = await apiService.getdata("modulemaster/");
      if (Array.isArray(response.data)) {
        setModules(response.data);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      Swal.fire({
        title: "Error!",
        text: "मॉडुलची माहिती लोड करताना त्रुटी आली",
        icon: "error",
        confirmButtonText: "ठीक आहे",
      });
    }
  };

  function formatDate(dateStr) {
    if (!dateStr) return "";
    const [year, month, day] = dateStr.split("-");
    return `${day}-${month}-${year}`;
  }

  const checkSystemDateFlag = async () => {
    try {
      const res = await apiService.getdata("systemflag/Flag");
      const flag = res.data;

      if (!flag.ignoreWarning) {
        Swal.fire({
          title: "⚠️",
          text: "आपल्या लॅपटॉप किंवा डिव्हाईसची तारीख स्वरूप dd/mm/yyyy या स्वरूपात आहे का ते तपासा. जर असेल, तर 'ठीक आहे' बटण दाबा. जर नाही, तर कृपया तारीख स्वरूप बदलण्यासाठी Date & Time Settings मध्ये जा.",
          icon: "warning",
          showCancelButton: true,
          confirmButtonText: "ठीक आहे (dd/mm/yyyy)",
          cancelButtonText: "हटवा",
        }).then(async (result) => {
          if (result.isConfirmed) {
            // User clicked "Don't show again"
            await apiService.postdata("systemflag/Flag");
          }
        });
      }
    } catch (err) {
      console.error("Error checking flag:", err);
    }
  };

  useEffect(() => {
    checkSystemDateFlag();
    fetchSchools();
    fetchModules();
  }, []);

  const [formData, setFormData] = useState({
    udiseNumber: "",
    startdate: "",
    enddate: "",
  });

  const handleChange = async (e) => {
    const { name, value } = e.target;
    setFormData((prevState) => ({
      ...prevState,
      [name]: value,
    }));

    if (name === "startdate" && value) {
      setFormData((prevState) => ({
        ...prevState,
        enddate: format(subDays(addYears(new Date(value), 1), 1), "yyyy-MM-dd"),
      }));
    }

    if (name === "udiseNumber" && value) {
      setIsLoading(true);
      try {
        const response = await apiService.getbyid(
          "api/subscription/check/",
          value
        );

        const data = await apiService.getdata(
          `api/subscription/modules/${value}`
        );

        // Always clear previous errors
        setErrors((prev) => ({ ...prev, udiseNumber: "" }));

        if (response.data === true) {
          // CASE 1: Some modules are expired
          setIsExpired(true);
          setFlag("renew");
          setButtonText("पुनर्नविनीत करणे");

          const expiredAllModules = await apiService.getdata(
            `api/subscription/expiredmodules/${value}`
          );

          const allModules = Array.isArray(data.data) ? data.data : [];

          setActiveModules(allModules);

          // Get ALL module IDs from module master
          const allModuleMasterIds = modules.map((module) => module.id);

          // Get subscribed module IDs (both active and expired)
          const allSubscribedModules = [
            ...allModules,
            ...expiredAllModules.data,
          ];
          const subscribedModuleIds = allSubscribedModules.map(
            (mod) => mod.moduleId?.id || mod.id
          );

          // Filter modules to show ONLY unsubscribed modules
          const filteredModules = modules.filter(
            (module) => !subscribedModuleIds.includes(module.id)
          );

          setModules(filteredModules);

          // Auto-select expired modules for editing
          const today = new Date();
          const start = format(today, "yyyy-MM-dd");
          const end = format(subDays(addYears(today, 1), 1), "yyyy-MM-dd");

          const preSelected = expiredAllModules.data.map((mod) => ({
            id: mod.moduleId?.id || mod.id,
            moduleName: mod.moduleId?.moduleName || mod.moduleName,
            startdate: start,
            enddate: end,
          }));

          setSelectedModules(preSelected);

          setFormData((prevState) => ({
            ...prevState,
            startdate: start,
            enddate: end,
          }));
        } else if (response.data === false) {
          // CASE 2: All modules are active (none expired)
          setIsExpired(false);
          setFlag("");
          setButtonText("मंजूर करा");
          setSelectedModules([]);

          const allModules = Array.isArray(data.data) ? data.data : [];
          setActiveModules(allModules);

          // Get subscribed module IDs
          const subscribedModuleIds = allModules.map((mod) => mod.moduleId.id);

          // Filter modules to show ONLY unsubscribed modules
          const filteredModules = modules.filter(
            (module) => !subscribedModuleIds.includes(module.id)
          );

          setModules(filteredModules);

          setErrors({
            ...errors,
            udiseNumber: "",
          });
        } else {
          // CASE 3: No subscriptions at all
          setIsExpired(true);
          setFlag("");
          setButtonText("मंजूर करा");
          setSelectedModules([]);
          setActiveModules([]); // No active modules

          // Show ALL modules from module master
          setErrors({
            ...errors,
            udiseNumber: `${response.data}`,
          });
        }
      } catch (error) {
        console.error("Error checking subscription:", error);
        Swal.fire({
          title: "त्रुटी!",
          text: "सदस्यता तपासताना त्रुटी आली.",
          icon: "error",
          confirmButtonText: "ठीक आहे",
        });
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleModuleSelection = (moduleId) => {
    const module = modules.find((m) => m.id === parseInt(moduleId));
    if (!module) return;

    // Check if module is already selected
    const isAlreadySelected = selectedModules.some((m) => m.id === module.id);

    if (isAlreadySelected) {
      Swal.fire({
        title: "सूचना",
        text: "हा मॉड्यूल आधीच निवडला आहे",
        icon: "info",
        confirmButtonText: "ठीक आहे",
      });
      return;
    }

    // Add module with default dates
    const newModule = {
      ...module,
      startdate: formData.startdate,
      enddate: formData.enddate,
      languageCode: "en",
    };

    setSelectedModules((prev) => [...prev, newModule]);
  };

  const removeModule = (moduleId) => {
    setSelectedModules((prev) => prev.filter((m) => m.id !== moduleId));
  };

  const updateModuleLanguage = (moduleId, languageCode) => {
    setSelectedModules((prev) =>
      prev.map((module) =>
        module.id === moduleId ? { ...module, languageCode } : module
      )
    );
  };

  const updateModuleDates = (moduleId, field, value) => {
    setSelectedModules((prev) =>
      prev.map((module) => {
        if (module.id === moduleId) {
          const updatedModule = { ...module, [field]: value };

          // Auto-calculate end date if start date is changed
          if (field === "startdate" && value) {
            updatedModule.enddate = format(
              subDays(addYears(new Date(value), 1), 1),
              "yyyy-MM-dd"
            );
          }

          return updatedModule;
        }
        return module;
      })
    );
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.udiseNumber) {
      newErrors.udiseNumber = "कृपया शाळेचा Udise क्रमांक निवडा";
    }

    if (selectedModules.length === 0) {
      newErrors.modules = "कृपया किमान एक मॉड्यूल निवडा";
    }

    // Validate each selected module
    selectedModules.forEach((module, index) => {
      if (!module.startdate) {
        newErrors[
          `module_${module.id}_startdate`
        ] = `${module.moduleName} साठी प्रारंभ तारीख आवश्यक आहे`;
      }
      if (!module.enddate) {
        newErrors[
          `module_${module.id}_enddate`
        ] = `${module.moduleName} साठी समाप्त तारीख आवश्यक आहे`;
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (validateForm()) {
      const result = await Swal.fire({
        title: "नोंदण करायची आहे का?",
        html: `
                    <div class="text-left">
                        <p><strong>शाळा:</strong> ${
                          schools.find(
                            (s) => s.udiseNo === Number(formData.udiseNumber)
                          )?.schoolName
                        }</p>
                        <p><strong>निवडलेले मॉड्यूल:</strong> ${
                          selectedModules.length
                        }</p>
                        <ul>
                            ${selectedModules
                              .map((m) => `<li>${m.moduleName}</li>`)
                              .join("")}
                        </ul>
                    </div>
                `,
        icon: "question",
        showCancelButton: true,
        showDenyButton: true,
        confirmButtonText: "जतन करा",
        denyButtonText: "जतन करा आणि पुढे चला",
        cancelButtonText: "रद्द करा",
        confirmButtonColor: "#3085d6",
        cancelButtonColor: "#d33",
      });

      if (result.isConfirmed || result.isDenied) {
        setIsLoading(true);
        try {
          // Prepare data for multiple modules
          const subscriptionData = selectedModules.map((module) => ({
            udiseNumber: formData.udiseNumber,
            moduleId: module.id,
            startdate: module.startdate,
            enddate: module.enddate,
            languageCode: module.languageCode || "en",
          }));

          if (flag === "renew") {
            // Handle renewal for multiple modules
            for (const moduleData of subscriptionData) {
              await apiService.post("api/subscription/renew", moduleData);
            }
            await Swal.fire({
              title: "सदास्यता माहिती यशस्वीरीत्या संपादित केली आहे!",
              text: `${selectedModules.length} मॉड्यूल यशस्वीरीत्या नूतनीकरण केले`,
              icon: "success",
              confirmButtonColor: "#3085d6",
            });
            setButtonText("मंजूर करा");
            setFlag("");
          } else {
            // Handle new subscription for multiple modules
            for (const moduleData of subscriptionData) {
              await apiService.post("api/subscription/create", moduleData);
            }
            await Swal.fire({
              title: "सदस्यता यशस्वीरीत्या नोंदवली आहे!",
              text: `${selectedModules.length} मॉड्यूल यशस्वीरीत्या नोंदवले`,
              icon: "success",
              confirmButtonColor: "#3085d6",
            });
          }

          fetchSchools();

          // Reset form
          setFormData({
            udiseNumber: "",
            startdate: "",
            enddate: "",
          });
          setSelectedModules([]);

          if (result.isDenied) {
            navigate("/developer");
          }
        } catch (error) {
          console.error("Error:", error);
          Swal.fire({
            title: "त्रुटी!",
            text: "डेटा जतन करण्यात अडचण आली.",
            icon: "error",
            confirmButtonColor: "#3085d6",
          });
        } finally {
          setIsLoading(false);
        }
      }
    }
  };

  return (
    <Container
      fluid
      className="subscription-container bg-light min-vh-100 d-flex justify-content-center align-items-center py-5"
    >
      <Card
        className="subscription-card border-0 shadow-lg rounded-lg"
        style={{ maxWidth: "900px", width: "100%" }}
      >
        <Card.Header className="text-center text-white py-4 rounded-top bg-primary">
          <div className="d-flex justify-content-between align-items-center">
            <div style={{ width: "30px" }}></div>
            <h3 className="m-0 fw-bold">सदस्यता नविनीकरण</h3>
            <Button
              variant="link"
              className="p-0 text-white"
              onClick={() => navigate("/developer/school")}
              style={{ width: "30px" }}
            >
              <FaTimes size={20} />
            </Button>
          </div>
        </Card.Header>

        <Card.Body className="p-4">
          {isLoading && (
            <div className="text-center py-5">
              <Spinner animation="border" variant="primary" />
              <p className="mt-2">लोड होत आहे...</p>
            </div>
          )}

          {!isLoading && (
            <Form onSubmit={handleSubmit}>
              {/* School Selection Section */}
              <div className="card mb-4 border-0 shadow-sm rounded-3">
                <div className="card-body p-4">
                  <h5 className="d-flex align-items-center gap-2 border-bottom pb-3 mb-4 fw-bold text-primary">
                    <FaSchool className="me-2" />
                    शाळेची माहिती
                  </h5>

                  <Form.Group className="mb-3">
                    <Form.Select
                      name="udiseNumber"
                      onChange={handleChange}
                      value={formData.udiseNumber}
                      isInvalid={!!errors.udiseNumber}
                      className="form-select-lg rounded-3 border-light-subtle"
                    >
                      <option value="">शाळा निवडा</option>
                      {Array.isArray(schools) &&
                        schools.map((school) => (
                          <option key={school.udiseNo} value={school.udiseNo}>
                            {school.schoolName}
                          </option>
                        ))}
                    </Form.Select>
                    <Form.Control.Feedback type="invalid">
                      {errors.udiseNumber}
                    </Form.Control.Feedback>
                  </Form.Group>
                </div>
              </div>

              {/* Module Selection Section */}
              <div className="card mb-4 border-0 shadow-sm rounded-3">
                <div className="card-body p-4">
                  <h5 className="d-flex align-items-center gap-2 border-bottom pb-3 mb-4 fw-bold text-primary">
                    <FaRegClock className="me-2" />
                    मॉड्यूल निवड
                    <Badge bg="info" className="ms-2">
                      {selectedModules.length} निवडले
                    </Badge>
                  </h5>

                  <Row className="mb-3">
                    <Col md={10}>
                      <Form.Select
                        className="form-select-lg rounded-3 border-light-subtle"
                        onChange={(e) => handleModuleSelection(e.target.value)}
                        value=""
                      >
                        <option value="">मॉड्यूल निवडा</option>
                        {modules.map((module) => (
                          <option key={module.id} value={module.id}>
                            {module.moduleName}
                          </option>
                        ))}
                      </Form.Select>
                    </Col>
                  </Row>

                  {errors.modules && (
                    <div className="text-danger mb-3">{errors.modules}</div>
                  )}

                  {activeModules.length > 0 && (
                    <div className="mb-4">
                      <h6 className="text-primary mb-3 d-flex align-items-center">
                        <FaCheck className="me-2 text-success" />
                        सक्रिय मॉड्यूल:
                        <Badge bg="success" className="ms-2">
                          {activeModules.length}
                        </Badge>
                      </h6>

                      <div className="d-flex flex-wrap gap-2">
                        {activeModules.map((module, index) => (
                          <div
                            key={index}
                            className="d-flex align-items-center gap-2 p-2 border border-success rounded bg-success bg-opacity-10"
                            style={{
                              borderLeft: "3px solid #28a745",
                              fontSize: "0.9rem",
                            }}
                          >
                            <FaCheck className="text-success" size={12} />
                            <span className="fw-bold text-dark">
                              {module.moduleId.moduleName}
                            </span>

                            <span className="mx-2">|</span>
                            <span className="text-muted"> भाषा: </span>
                            <span className="fw-medium ms-1">
                              {module.languageCode === "en"
                                ? "इंग्रजी"
                                : "मराठी"}
                            </span>
                            <span className="mx-2">|</span>
                            <FaCalendarAlt className="text-primary" size={12} />
                            <span className="text-muted">प्रारंभ तारीख:</span>
                            <span className="fw-medium ms-1">
                              {formatDate(module.subscriptionStartDate)}
                            </span>
                            <span className="mx-2">|</span>
                            <FaCalendarAlt className="text-primary" size={12} />
                            <span className="text-muted">समाप्त तारीख:</span>
                            <span className="fw-medium ms-1">
                              {formatDate(module.subscriptionEndDate)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Selected Modules List */}
                  {selectedModules.length > 0 && (
                    <div>
                      <h6 className="text-primary mb-3">निवडलेले मॉड्यूल:</h6>
                      <ListGroup>
                        {selectedModules.map((module) => (
                          <ListGroup.Item
                            key={module.id}
                            className="border-0 shadow-sm rounded-3 mb-3"
                          >
                            <div className="d-flex justify-content-between align-items-center mb-3">
                              <h6 className="mb-0 text-primary fw-bold">
                                {module.moduleName}
                              </h6>
                              <Button
                                variant="outline-danger"
                                size="sm"
                                onClick={() => removeModule(module.id)}
                              >
                                <FaTrash />
                              </Button>
                            </div>

                            <Row>
                              <Col md={4}>
                                <Form.Group className="mb-3">
                                  <Form.Label className="fw-medium">
                                    भाषा निवडा
                                  </Form.Label>
                                  <Form.Select
                                    value={module.languageCode || "en"}
                                    onChange={(e) =>
                                      updateModuleLanguage(
                                        module.id,
                                        e.target.value
                                      )
                                    }
                                    className="form-select-lg rounded-3 border-light-subtle"
                                  >
                                    {languages.map((lang) => (
                                      <option key={lang.code} value={lang.code}>
                                        {lang.name}
                                      </option>
                                    ))}
                                  </Form.Select>
                                </Form.Group>
                              </Col>
                              <Col md={4}>
                                <Form.Group className="mb-3">
                                  <Form.Label className="fw-medium">
                                    प्रारंभ तारीख
                                  </Form.Label>
                                  <Form.Control
                                    type="date"
                                    value={module.startdate}
                                    onChange={(e) =>
                                      updateModuleDates(
                                        module.id,
                                        "startdate",
                                        e.target.value
                                      )
                                    }
                                    isInvalid={
                                      !!errors[`module_${module.id}_startdate`]
                                    }
                                    className="form-control-lg rounded-3 border-light-subtle"
                                  />
                                  <Form.Control.Feedback type="invalid">
                                    {errors[`module_${module.id}_startdate`]}
                                  </Form.Control.Feedback>
                                </Form.Group>
                              </Col>
                              <Col md={4}>
                                <Form.Group className="mb-3">
                                  <Form.Label className="fw-medium">
                                    समाप्त तारीख
                                  </Form.Label>
                                  <Form.Control
                                    type="date"
                                    value={module.enddate}
                                    onChange={(e) =>
                                      updateModuleDates(
                                        module.id,
                                        "enddate",
                                        e.target.value
                                      )
                                    }
                                    isInvalid={
                                      !!errors[`module_${module.id}_enddate`]
                                    }
                                    className="form-control-lg rounded-3 border-light-subtle"
                                    readOnly
                                  />
                                  <Form.Control.Feedback type="invalid">
                                    {errors[`module_${module.id}_enddate`]}
                                  </Form.Control.Feedback>
                                  <Form.Text className="text-muted">
                                    सदस्यता एक वर्षासाठी वैध आहे
                                  </Form.Text>
                                </Form.Group>
                              </Col>
                            </Row>
                          </ListGroup.Item>
                        ))}
                      </ListGroup>
                    </div>
                  )}
                </div>
              </div>

              {/* Submit Button */}
              <div className="d-flex justify-content-center mt-4">
                <Button
                  type="submit"
                  className="px-5 py-3 rounded-pill fw-bold"
                  style={{
                    background:
                      "linear-gradient(135deg, #1e3c72 0%, #2a5298 100%)",
                    border: "none",
                    minWidth: "200px",
                  }}
                  disabled={isLoading || selectedModules.length === 0}
                >
                  {isLoading ? (
                    <>
                      <Spinner
                        as="span"
                        animation="border"
                        size="sm"
                        role="status"
                        aria-hidden="true"
                        className="me-2"
                      />
                      प्रक्रिया चालू आहे...
                    </>
                  ) : (
                    <>
                      {buttonText} ({selectedModules.length} मॉड्यूल){" "}
                      <FaArrowRight className="ms-2" />
                    </>
                  )}
                </Button>
              </div>
            </Form>
          )}
        </Card.Body>
      </Card>
    </Container>
  );
};

export default Subscription;
