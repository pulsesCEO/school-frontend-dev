import React from "react";
import StudentManagement from "../modules/StudentManagement";
import Account from "../modules/Account";
import AddSchoolInfo from "../components/AddSchoolInfo";
import StaffList from "../components/StaffList";
import AddClass from "../components/AddClass";
import AddStaffMember from "../components/AddStaffMember";
import StateForm from "../components/StateForm";
import DistrictForm from "../components/DistrictForm";
import TehsilForm from "../components/TehsilForm";
import VillageOrCityForm from "../components/VillageOrCityForm";
import { Route, Routes } from "react-router-dom";
import { Container } from "react-bootstrap";


function HeadmasterDashboard() {
  return (
    <Container fluid>
      <Routes>
        <Route path="school" element={<AddSchoolInfo />} />
        <Route path="staff" element={<StaffList />} />
        <Route path="class" element={<AddClass />} />
        <Route path="staffAdd" element={<AddStaffMember />} />
        <Route path="state" element={<StateForm />} />
        <Route path="district" element={<DistrictForm />} />
        <Route path="tehsil" element={<TehsilForm />} />
        <Route path="village" element={<VillageOrCityForm />} />
      </Routes>
    </Container>
  );
}

export default HeadmasterDashboard;
