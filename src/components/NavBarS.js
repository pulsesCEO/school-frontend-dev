import React, { useContext, useEffect, useState } from "react";
// import { ColorContext } from '../contexts/ColorContext';
import {
  Container,
  Row,
  Col,
  Nav,
  Navbar,
  Card,
  Table,
  Button,
  Badge,
  Form,
  Dropdown,
  Offcanvas,
  NavbarText,
} from "react-bootstrap";
import {
  FiHome,
  FiFileText,
  FiUsers,
  FiSettings,
  FiLogOut,
  FiPlusCircle,
  FiFilter,
  FiSearch,
  FiEdit,
  FiEye,
  FiTrash2,
  FiBell,
  FiBarChart2,
  FiMenu,
} from "react-icons/fi";
import { CgProfile } from "react-icons/cg";
import { Link, useNavigate } from "react-router-dom";
import { authService } from "../services/authService";
import "../styling/NavBar.css";
import { jwtDecode } from "jwt-decode";
import apiService from "../services/api.service";
import { useLanguage } from '../services/LanguageContext';

function NavBarS({ role }) {
  const handleShowSidebar = () => setShowSidebar(true);
  const [showSidebar, setShowSidebar] = useState(false);
  const handleCloseSidebar = () => setShowSidebar(false);
  const [username, setUsername] = useState(
    jwtDecode(sessionStorage.getItem("token"))?.username
  );
  const [schoolName, setSchoolName] = useState("");
  const tokens = jwtDecode(sessionStorage.getItem("token"));
    const { t} = useLanguage();

  const handleLogout = () => {
    authService.logout();
  };
  // const { colors } = useContext(ColorContext);

  useEffect(() => {
    const fetchSchoolData = async () => {
      if (tokens?.role !== "DEVELOPER") {
        const schoolData = await apiService.getbyid("school/", tokens?.udiseNo);
        setSchoolName(schoolData.data.schoolName);
      }
    };

    fetchSchoolData();
  }, []);
 

  return (
    <div className="navbar-wrapper">
      <Navbar
        style={{ backgroundColor: "black", padding: "0.5rem" }}
        variant="dark"
        expand="md"
        fixed="top"
        className="shadow-sm"
      >
        <Container fluid>
          <Navbar.Brand className="d-flex align-items-center me-auto py-0">
            <span className="d-none d-sm-inline" style={{ color: "white" }}>
              शाळा व्यवस्थापन प्रणाली
            </span>
            <span className="d-inline d-sm-none" style={{ color: "white" }}>
              SMS
            </span>
          </Navbar.Brand>
          {role !== "DEVELOPER" && (
            <div
              className="position-absolute top-50 start-50 translate-middle text-center"
              style={{ color: "white", fontSize: "1.25rem", fontWeight: "600" }}
            >
              {schoolName}
            </div>
          )}
          <Navbar.Toggle aria-controls="basic-navbar-nav" />
          <Navbar.Collapse id="basic-navbar-nav">
            <Nav className="ms-auto align-items-center">
              <>
                {role == "DEVELOPER" && (
                  <Nav className="ms-auto align-items-center">
                    <Nav.Link className="" as={Link} to={"/developer/school"}>
                      शाळा नोंदणी करा
                    </Nav.Link>
                    <Dropdown as={Nav.Item} className="me-2">
                      <Dropdown.Toggle as={Nav.Link}>
                        सदस्यता नविनीकरण आणि इतर
                        {/* शाळेची व वपरकर्त्यांची  */}
                      </Dropdown.Toggle>
                      <Dropdown.Menu
                        style={{
                          color: "white",
                          backgroundColor: "black",
                          padding: "0.5rem",
                        }}
                      >
                        <Dropdown.Item as={Link} to={"/developer/subscription"}>
                          सदस्यता नविनीकरण किंवा नूतनीकरण करा
                        </Dropdown.Item>
                        <Dropdown.Item
                          as={Link}
                          to={"/developer/updateqrcodeandnumber"}
                        >
                          क्यूआर आणि संपर्क अपडेट
                        </Dropdown.Item>
                      </Dropdown.Menu>
                    </Dropdown>
                    <Dropdown as={Nav.Item} className="me-2">
                      <Dropdown.Toggle as={Nav.Link}>
                        माहिती पहा
                        {/* शाळेची व वपरकर्त्यांची  */}
                      </Dropdown.Toggle>
                      <Dropdown.Menu
                        style={{
                          color: "white",
                          backgroundColor: "black",
                          padding: "0.5rem",
                        }}
                      >
                        <Dropdown.Item as={Link} to={"/developer/view"}>
                          शाळेची माहिती पहा
                        </Dropdown.Item>
                        <Dropdown.Item as={Link} to={"/developer/view-users"}>
                          वपरकर्त्यांची माहिती पहा
                        </Dropdown.Item>
                      </Dropdown.Menu>
                    </Dropdown>
                    <Dropdown as={Nav.Item} className="me-2">
                      <Dropdown.Toggle as={Nav.Link}>
                         {t('navbar.location','Entering location information')}
                      </Dropdown.Toggle>
                      <Dropdown.Menu
                        style={{
                          color: "white",
                          backgroundColor: "black",
                          padding: "0.5rem",
                        }}
                      >
                        <Dropdown.Item as={Link} to={"/developer/state"}>
                           {t('navbar.state','Entering State')}
                        </Dropdown.Item>
                        <Dropdown.Item as={Link} to={"/developer/district"}>
                           {t('navbar.district','Entering District')}
                        </Dropdown.Item>
                        <Dropdown.Item as={Link} to={"/developer/tehsil"}>
                           {t('navbar.taluka','Entering Taluka')}
                        </Dropdown.Item>
                        <Dropdown.Item as={Link} to={"/developer/village"}>
                          {t('navbar.villageOrcity','Entering a village or city')}
                        </Dropdown.Item>
                      </Dropdown.Menu>
                    </Dropdown>
                  </Nav>
                )}
                {role == "clerk" ||
                  (role == "headmaster" && (
                    <Nav className="ms-auto align-items-center">
                      <Dropdown as={Nav.Item} className="me-2">
                        <Dropdown.Toggle as={Nav.Link}>
                          {t('navbar.location','Entering location information')}
                        </Dropdown.Toggle>
                        <Dropdown.Menu
                          style={{
                            color: "white",
                            backgroundColor: "black",
                            padding: "0.5rem",
                          }}
                        >
                          <Dropdown.Item as={Link} to={`/${role}/state`}>
                            {t('navbar.state','Entering State')}
                          </Dropdown.Item>
                          <Dropdown.Item as={Link} to={`/${role}/district`}>
                            {t('navbar.district','Entering District')}
                          </Dropdown.Item>
                          <Dropdown.Item as={Link} to={`/${role}/tehsil`}>
                           {t('navbar.taluka','Entering Taluka')}
                          </Dropdown.Item>
                          <Dropdown.Item as={Link} to={`/${role}/village`}>
                            {t('navbar.villageOrcity','Entering a village or city')}
                          </Dropdown.Item>
                        </Dropdown.Menu>
                      </Dropdown>
                    </Nav>
                  ))}

                <Dropdown align="end">
                  <Dropdown.Toggle
                    className="btn-sm d-flex align-items-center"
                    id="profile-dropdown"
                  >
                    <span className="d-none d-md-inline me-2">
                      {`${username} | ${role}`.toUpperCase()}
                    </span>
                    <div
                      className="rounded-circle d-flex align-items-center justify-content-center"
                      style={{ width: "32px", height: "32px" }}
                    >
                      <CgProfile style={{ width: "28px", height: "28px" }} />
                    </div>
                  </Dropdown.Toggle>
                  <Dropdown.Menu className="dropdown-menu-end shadow">
                    <Dropdown.Item onClick={handleLogout}>
                      <FiLogOut className="me-2" /> {t('navbar.logout','Log out')}
                    </Dropdown.Item>
                  </Dropdown.Menu>
                </Dropdown>
              </>
            </Nav>
          </Navbar.Collapse>
        </Container>
      </Navbar>
    </div>
  );
}

export default NavBarS;
