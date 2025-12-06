import React, { useEffect, useState, useCallback } from "react";
import {
  BiMap,
  BiInfoCircle,
  BiUserCircle,
  BiBook,
  BiHome,
  BiUserPlus,
  BiReset,
  BiSearch,
} from "react-icons/bi";
import apiService from "../services/api.service";
import CombinedDropdownInput from "./CombinedDropdownInput"; // Assuming this component can handle error/validationClass props
import { jwtDecode } from "jwt-decode";
import Swal from "sweetalert2";
import Next from "./Next";
import { useNavigate } from "react-router-dom";
import helper from "../services/helper.service";
import { useLanguage } from "../services/LanguageContext";
import Autocomplete from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";
import AddBirthPlaceModal from "./AddBirthPlaceModal";
import StateModal from "./StateModal";
import DistrictModal from "./DistrictModal";
import TehsilModal from "./TehsilModal";
import VillageOrCityModal from "./VillageOrCityModal";

// --- Marathi Date Conversion Helpers ---
const marathiDays = [
  "",
  "एक",
  "दोन",
  "तीन",
  "चार",
  "पाच",
  "सहा",
  "सात",
  "आठ",
  "नऊ",
  "दहा",
  "अकरा",
  "बारा",
  "तेरा",
  "चौदा",
  "पंधरा",
  "सोळा",
  "सतरा",
  "अठरा",
  "एकोणवीस",
  "वीस",
  "एकवीस",
  "बावीस",
  "तेवीस",
  "चोवीस",
  "पंचवीस",
  "सव्वीस",
  "सत्तावीस",
  "अठ्ठावीस",
  "एकोणतीस",
  "तीस",
  "एकतीस",
];

const englishDays = [
  "",
  "First",
  "Second",
  "Third",
  "Fourth",
  "Fifth",
  "Sixth",
  "Seventh",
  "Eighth",
  "Ninth",
  "Tenth",
  "Eleventh",
  "Twelfth",
  "Thirteenth",
  "Fourteenth",
  "Fifteenth",
  "Sixteenth",
  "Seventeenth",
  "Eighteenth",
  "Nineteenth",
  "Twentieth",
  "Twenty First",
  "Twenty Second",
  "Twenty Third",
  "Twenty Fourth",
  "Twenty Fifth",
  "Twenty Sixth",
  "Twenty Seventh",
  "Twenty Eighth",
  "Twenty Ninth",
  "Thirtieth",
  "Thirty First",
];

const marathiMonths = [
  "जानेवारी",
  "फेब्रुवारी",
  "मार्च",
  "एप्रिल",
  "मे",
  "जून",
  "जुलै",
  "ऑगस्ट",
  "सप्टेंबर",
  "ऑक्टोबर",
  "नोव्हेंबर",
  "डिसेंबर",
];

const englishMonths = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

// Corrected Marathi Year words lookup
const marathiYearWordsLookup = {
  1980: "एकोणीसशे ऐंशी",
  1981: "एकोणीसशे एक्याऐंशी",
  1982: "एकोणीसशे ब्याऐंशी",
  1983: "एकोणीसशे त्र्याऐंशी",
  1984: "एकोणीसशे चौऱ्याऐंशी",
  1985: "एकोणीसशे पंच्याऐंशी",
  1986: "एकोणीसशे शहाऐंशी",
  1987: "एकोणीसशे सत्याऐंशी",
  1988: "एकोणीसशे अठ्ठ्याऐंशी",
  1989: "एकोणीसशे एकोणनव्वद",
  1990: "एकोणीसशे नव्वद",
  1991: "एकोणीसशे एक्याण्णव",
  1992: "एकोणीसशे ब्याण्णव",
  1993: "एकोणीसशे त्र्याण्णव",
  1994: "एकोणीसशे चौऱ्याण्णव",
  1995: "एकोणीसशे पंच्याण्णव",
  1996: "एकोणीसशे शहाण्णव",
  1997: "एकोणीसशे सत्याण्णव",
  1998: "एकोणीसशे अठ्ठ्याण्णव",
  1999: "एकोणीसशे नव्याण्णव",
  2000: "दोन हजार",
  2001: "दोन हजार एक",
  2002: "दोन हजार दोन",
  2003: "दोन हजार तीन",
  2004: "दोन हजार चार",
  2005: "दोन हजार पाच",
  2006: "दोन हजार सहा",
  2007: "दोन हजार सात",
  2008: "दोन हजार आठ",
  2009: "दोन हजार नऊ",
  2010: "दोन हजार दहा",
  2011: "दोन हजार अकरा",
  2012: "दोन हजार बारा",
  2013: "दोन हजार तेरा",
  2014: "दोन हजार चौदा",
  2015: "दोन हजार पंधरा",
  2016: "दोन हजार सोळा",
  2017: "दोन हजार सतरा",
  2018: "दोन हजार अठरा",
  2019: "दोन हजार एकोणीस",
  2020: "दोन हजार वीस",
  2021: "दोन हजार एकवीस",
  2022: "दोन हजार बावीस",
  2023: "दोन हजार तेवीस",
  2024: "दोन हजार चोवीस",
  2025: "दोन हजार पंचवीस",
  2026: "दोन हजार सव्वीस",
  2027: "दोन हजार सत्तावीस",
  2028: "दोन हजार अठ्ठावीस",
  2029: "दोन हजार एकोणतीस",
  2030: "दोन हजार तीस",
  2031: "दोन हजार एकतीस",
  2032: "दोन हजार बत्तीस",
  2033: "दोन हजार तेहतीस",
  2034: "दोन हजार चौतीस",
  2035: "दोन हजार पस्तीस",
};

// English year words lookup
const englishYearWordsLookup = {
  1980: "Nineteen Eighty",
  1981: "Nineteen Eighty One",
  1982: "Nineteen Eighty Two",
  1983: "Nineteen Eighty Three",
  1984: "Nineteen Eighty Four",
  1985: "Nineteen Eighty Five",
  1986: "Nineteen Eighty Six",
  1987: "Nineteen Eighty Seven",
  1988: "Nineteen Eighty Eight",
  1989: "Nineteen Eighty Nine",
  1990: "Nineteen Ninety",
  1991: "Nineteen Ninety One",
  1992: "Nineteen Ninety Two",
  1993: "Nineteen Ninety Three",
  1994: "Nineteen Ninety Four",
  1995: "Nineteen Ninety Five",
  1996: "Nineteen Ninety Six",
  1997: "Nineteen Ninety Seven",
  1998: "Nineteen Ninety Eight",
  1999: "Nineteen Ninety Nine",
  2000: "Two Thousand",
  2001: "Two Thousand One",
  2002: "Two Thousand Two",
  2003: "Two Thousand Three",
  2004: "Two Thousand Four",
  2005: "Two Thousand Five",
  2006: "Two Thousand Six",
  2007: "Two Thousand Seven",
  2008: "Two Thousand Eight",
  2009: "Two Thousand Nine",
  2010: "Two Thousand Ten",
  2011: "Two Thousand Eleven",
  2012: "Two Thousand Twelve",
  2013: "Two Thousand Thirteen",
  2014: "Two Thousand Fourteen",
  2015: "Two Thousand Fifteen",
  2016: "Two Thousand Sixteen",
  2017: "Two Thousand Seventeen",
  2018: "Two Thousand Eighteen",
  2019: "Two Thousand Nineteen",
  2020: "Two Thousand Twenty",
  2021: "Two Thousand Twenty One",
  2022: "Two Thousand Twenty Two",
  2023: "Two Thousand Twenty Three",
  2024: "Two Thousand Twenty Four",
  2025: "Two Thousand Twenty Five",
  2026: "Two Thousand Twenty Six",
  2027: "Two Thousand Twenty Seven",
  2028: "Two Thousand Twenty Eight",
  2029: "Two Thousand Twenty Nine",
  2030: "Two Thousand Thirty",
  2031: "Two Thousand Thirty One",
  2032: "Two Thousand Thirty Two",
  2033: "Two Thousand Thirty Three",
  2034: "Two Thousand Thirty Four",
  2035: "Two Thousand Thirty Five",
};

function getDateWords(dateStr, language = "mr") {
  if (!dateStr) return "";
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return "";

    const day = date.getDate();
    const month = date.getMonth(); // 0-indexed
    const year = date.getFullYear();

    let dayText, monthText, yearText;

    if (language === "mr") {
      // Marathi
      dayText = marathiDays[day];
      monthText = marathiMonths[month];
      yearText = marathiYearWordsLookup[year] || year.toString();
    } else {
      // English
      dayText = englishDays[day] || day.toString();
      monthText = englishMonths[month];
      yearText = englishYearWordsLookup[year] || year.toString();
    }

    if (!dayText || !monthText) {
      console.warn("Could not convert date parts", {
        day,
        month,
        year,
        language,
      });
      return ""; // Return empty if any part failed
    }

    return `${dayText} ${monthText} ${yearText}`;
  } catch (error) {
    console.error("Error converting date:", error);
    return "";
  }
}

// --- End Helpers ---

function AddStudent() {
  const { t } = useLanguage();

  const [birthPlaces, setBirthPlaces] = useState([]);
  console.log(birthPlaces);
  
  const [states, setStates] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [tehsils, setTehsils] = useState([]);
  const [villages, setVillages] = useState([]);
  const [filterdistrict, setFilterDistrict] = useState([]);
  const [filteredTehsils, setFilteredTehsils] = useState([]);
  const [filteredVillages, setFilteredVillages] = useState([]);
  const [standards, setStandards] = useState([]);
  const [students, setStudents] = useState([]);
  const [errors, setErrors] = useState({}); // Combined state for immediate feedback and submit errors
  const navigate = useNavigate();
  const [buttonRole, setButtonRole] = useState("");
  const [studentId, setStudentId] = useState(null);
  const [language, setLanguage] = useState("");
  const [submitButtonText, setSubmitButtonText] = useState(
    t("addStudent.SubmitRegistrationBtn", "Submit Registration")
  );
  const [showAddModal, setShowAddModal] = useState(false);
  const [showStateModal, setShowStateModal] = useState(false);
  const [showDistrictModal, setShowDistrictModal] = useState(false);
  const [showTehsilModal, setShowTehsilModal] = useState(false);
  const [showVillageModal, setShowVillageModal] = useState(false);
  const STORAGE_KEY = "addStudentFormData";

  const casteOptions = [
    t("addStudent.CasteBrahmin", "Brahmin"),
    t("addStudent.CasteMaratha", "Maratha"),
    t("addStudent.CasteRajput", "Rajput"),
    t("addStudent.CasteBaniya", "Baniya"),
    t("addStudent.CasteKayastha", "Kayastha"),
    t("addStudent.CasteJain", "Jain"),
    t("addStudent.CasteSikh", "Sikh"),
    t("addStudent.CasteChristian", "Christian"),
    t("addStudent.CasteLingayat", "Lingayat"),
    t("addStudent.CasteCKP", "CKP"),
    t("addStudent.CasteTeli", "Teli"),
    t("addStudent.CasteGurjar", "Gurjar"),
    t("addStudent.CasteKhatri", "Khatri"),

    t("addStudent.CasteKunbi", "Kunbi"),
    t("addStudent.CasteYadav", "Yadav"),
    t("addStudent.CasteMali", "Mali"),
    t("addStudent.CasteLohar", "Lohar"),
    t("addStudent.CasteNai", "Nhavi"),
    t("addStudent.CasteDhangar", "Dhangar"),
    t("addStudent.CasteAgri", "Agri"),
    t("addStudent.CasteKoli", "Koli"),
    t("addStudent.CasteBhovi", "Bhovi"),
    t("addStudent.CasteSutar", "Sutar"),
    t("addStudent.CasteReddy", "Reddy"),
    t("addStudent.CasteKurmi", "Kurmi"),
    t("addStudent.CasteJat", "Jat"),
    t("addStudent.CastePatil", "Patil"),
    t("addStudent.CasteBhandari", "Bhandari"),
    t("addStudent.CasteBhoi", "Bhoi"),
    t("addStudent.CasteKumbhar", "Kumbhar"),

    t("addStudent.CasteMahar", "Mahar"),
    t("addStudent.CasteChambhar", "Chambhar"),
    t("addStudent.CasteMang", "Mang"),
    t("addStudent.CasteMatang", "Matang"),
    t("addStudent.CasteDhor", "Dhor"),
    t("addStudent.CasteBhangi", "Bhangi"),
    t("addStudent.CasteChamar", "Chamar"),
    t("addStudent.CasteBalai", "Balai"),
    t("addStudent.CasteHoleya", "Holeya"),
    t("addStudent.CasteMala", "Mala"),
    t("addStudent.CasteMadiga", "Madiga"),

    t("addStudent.CasteBhil", "Bhil"),
    t("addStudent.CasteGond", "Gond"),
    t("addStudent.CasteWarli", "Warli"),
    t("addStudent.CasteKoliMahadev", "Koli Mahadev"),
    t("addStudent.CasteThakur", "Thakur"),
    t("addStudent.CasteOraon", "Oraon"),
    t("addStudent.CasteMunda", "Munda"),
    t("addStudent.CasteSantal", "Santal"),
    t("addStudent.CasteGadiyaLohar", "Gadiya Lohar"),
    t("addStudent.CastePardhi", "Pardhi"),
    t("addStudent.CasteKatkari", "Katkari"),
    t("addStudent.CasteKolam", "Kolam"),
    t("addStudent.CasteHalba", "Halba"),
  ];

  const isOnlyMarathi = (input) => {
    const marathiRegex = /^[\u0900-\u097F\s.,-]+$/;
    return marathiRegex.test(input);
  };

  const isOnlyNumbers = (text) => /^[0-9]*$/.test(text);
  // Removed separate warningMessage state, integrated into errors

  const school = jwtDecode(sessionStorage.getItem("token"))?.udiseNo;
  const userLanguage = sessionStorage.getItem("userLanguage") || "mr";

  const initialFormData = {
    // Registration Information
    registerNumber: "",
    apparId: "",
    studentId: "",
    permanentEducationNumber: "",
    // Personal Information
    gender: "",
    surName: "",
    studentName: "",
    fatherName: "",
    motherName: "",
    nationality: "",
    motherTongue: "",
    religion: "",
    caste: "",
    subCast: "",
    dateOfBirth: "",
    dateOfBirthInWord: "",
    // Contact Information
    residentialAddress: "",
    mobileNo: "",
    // Birth Place Information
    birthPlace: "",
    villageOfBirth: "",
    tehasilOfBirth: "",
    districtOfBirth: "",
    stateOfBirth: "",
    // Academic Information
    lastSchoolUdiseNo: "",
    admissionDate: "",
    whichStandardAdmitted: "",
    // Additional Information
    adhaarNumber: "",
    ebcInformation: "",
    minorityInformation: "",
    casteCategory: "",
    eligibleForWhichScholarship: "",
  };

  const [formData, setFormData] = useState(() => {
    const savedData = sessionStorage.getItem(STORAGE_KEY); // Or localStorage
    return savedData ? JSON.parse(savedData) : initialFormData;
  });

  // --- Data Fetching useEffect ---
  useEffect(() => {
    apiService
      .getdata("birthPlace/")
      .then((response) => setBirthPlaces(response.data));
    apiService.getdata("state/").then((response) => setStates(response.data));
    apiService
      .getdata("district/")
      .then((response) => setDistricts(response.data));
    apiService.getdata("tehsil/").then((response) => setTehsils(response.data));
    apiService
      .getdata("village/")
      .then((response) => setVillages(response.data));

    setLanguage(sessionStorage.getItem("userLanguage") || "en");

    if (school) {
      apiService
        .getbyid("standardmaster/getbyudise/", school)
        .then((response) => setStandards(response.data));
      apiService
        .getbyid("student/byudise/", school)
        .then((response) => setStudents(response.data));
    } else {
      console.error("School UDISE number not found in token.");
      // Handle error appropriately, maybe redirect or show message
    }
  }, [school]);

  // --- Dropdown Filtering useEffects ---
  useEffect(() => {
    if (formData.stateOfBirth) {
      const filtered = districts.filter(
        (d) => d.state.id === parseInt(formData.stateOfBirth)
      );
      setFilterDistrict(filtered);
      if (
        formData.districtOfBirth &&
        !filtered.some((d) => d.id === parseInt(formData.districtOfBirth))
      ) {
        setFormData((prev) => ({
          ...prev,
          districtOfBirth: "",
          tehasilOfBirth: "",
          villageOfBirth: "",
        }));
        setFilteredTehsils([]);
        setFilteredVillages([]);
      }
    } else {
      setFilterDistrict([]);
    }
  }, [formData.stateOfBirth, districts, formData.districtOfBirth]);

  useEffect(() => {
    if (formData.districtOfBirth) {
      const filtered = tehsils.filter(
        (t) => t.district.id === parseInt(formData.districtOfBirth)
      );
      setFilteredTehsils(filtered);
      if (
        formData.tehasilOfBirth &&
        !filtered.some((t) => t.id === parseInt(formData.tehasilOfBirth))
      ) {
        setFormData((prev) => ({
          ...prev,
          tehasilOfBirth: "",
          villageOfBirth: "",
        }));
        setFilteredVillages([]);
      }
    } else {
      setFilteredTehsils([]);
    }
  }, [formData.districtOfBirth, tehsils, formData.tehasilOfBirth]);

  useEffect(() => {
    if (formData.tehasilOfBirth) {
      const filtered = villages.filter(
        (v) => v.tehsil.id === parseInt(formData.tehasilOfBirth)
      );
      setFilteredVillages(filtered);
      if (
        formData.villageOfBirth &&
        !filtered.some((v) => v.id === parseInt(formData.villageOfBirth))
      ) {
        setFormData((prev) => ({ ...prev, villageOfBirth: "" }));
      }
    } else {
      setFilteredVillages([]);
    }
  }, [formData.tehasilOfBirth, villages, formData.villageOfBirth]);

  useEffect(() => {
    console.log(
      "ATTEMPTING TO SAVE TO SESSION STORAGE. Current formData:",
      formData
    ); // DEBUG LINE 1
    try {
      const stringifiedData = JSON.stringify(formData);
      console.log("Stringified data to save:", stringifiedData); // DEBUG LINE 2
      sessionStorage.setItem(STORAGE_KEY, stringifiedData);
      console.log(
        "Successfully called sessionStorage.setItem. Check dev tools now."
      ); // DEBUG LINE 3
    } catch (error) {
      console.error("Error saving form data to session storage:", error);
    }
  }, [formData]); // This effect runs every time formData changes

  useEffect(() => {
    // Update dateOfBirthInWord when language changes and dateOfBirth exists
    if (formData.dateOfBirth) {
      const dateInWords = getDateWords(formData.dateOfBirth, userLanguage);
      setFormData((prev) => ({
        ...prev,
        dateOfBirthInWord: dateInWords,
      }));
    }
  }, [userLanguage]);

  const isDateValid = (dateString) => {
    const inputDate = new Date(dateString);
    const today = new Date();
    // Set both dates to midnight for accurate comparison
    today.setHours(0, 0, 0, 0);
    inputDate.setHours(0, 0, 0, 0);
    return inputDate <= today;
  };

  // Add new birthplace dynamically
  const handleAddSuccess = (newBirthPlace) => {
    setBirthPlaces((prev) => [...prev, newBirthPlace]);
  };

  // --- Validation Function (for Submit) ---
  const validateForm = useCallback(() => {
    const newErrors = {};
    const nameRegex = /^[a-zA-Z\s\u0900-\u097F.]+$/; // Allows letters, spaces, Marathi chars, dots
    const mobileRegex = /^\d{10}$/;
    const adhaarRegex = /^\d{12}$/;
    const apparIdRegex = /^\d{10}$/;
    const studentIdRegex = /^\d{19}$/;
    const registerNumRegex = /^\S+$/; // Basic check: no whitespace allowed
    const permanentEducationNumberRegex = /^\d{1}$/;

    // Helper for uniqueness check
    const isTaken = (field, value) => {
      if (!value) return false;
      return students.some(
        (item) =>
          item[field]?.toString().trim() === value.toString().trim() &&
          item.school?.udiseNo === school
      );
    };

    // ** Registration Info **
    if (!formData.registerNumber.trim())
      newErrors.registerNumber = t(
        "addStudent.RegisterNumberCheckRequired",
        "Registration number is required."
      );
    else if (!registerNumRegex.test(formData.registerNumber))
      newErrors.registerNumber = t(
        "addStudent.RegisterNumberCheckNoSpace",
        "Registration number should not contain spaces."
      );
    else if (isTaken("registerNumber", formData.registerNumber))
      newErrors.registerNumber = t(
        "addStudent.RegisterNumberCheckAlreadyUsed",
        "This registration number is already in use."
      );

    if (formData.apparId && !apparIdRegex.test(formData.apparId))
      newErrors.apparId = t(
        "addStudent.ApparIdCheckLength",
        "Appar ID must be 10 digits."
      );
    else if (formData.apparId && isTaken("apparId", formData.apparId))
      newErrors.apparId = t(
        "addStudent.ApparIdCheckAlreadyExists",
        "This Appar ID already exists."
      );

    if (formData.studentId && !studentIdRegex.test(formData.studentId))
      newErrors.studentId = t(
        "addStudent.StudentIdCheckLength",
        "Student ID must be 19 digits."
      );
    else if (formData.studentId && isTaken("studentId", formData.studentId))
      newErrors.studentId = t(
        "addStudent.StudentIdCheckAlreadyExists",
        "This Student ID already exists."
      );

    // if (formData.permanentEducationNumber) {
    //   newErrors.permanentEducationNumber = t(
    //     "addStudent.permanentEducationNumberCheckLength",
    //     "Permanent Education Number must be 11 digits."
    //   );
    // } else if (
    //   formData.permanentEducationNumber &&
    //   isTaken("permanentEducationNumber", formData.permanentEducationNumber)
    // ) {
    //   newErrors.permanentEducationNumber = t(
    //     "addStudent.permanentEducationNumberCheckAlreadyExists",
    //     "This Permanent Education Number already exists."
    //   );
    // }

    // ** Personal Info **
    if (!formData.gender)
      newErrors.gender = t(
        "addStudent.StudentGenderRequired",
        "Gender selection is required."
      );
    if (!formData.surName.trim())
      newErrors.surName = t(
        "addStudent.StudentLastNameRequired",
        "Last name is required."
      );
    else if (!nameRegex.test(formData.surName)) {
      if (userLanguage === "mr") {
        newErrors.surName = "आडनावात फक्त अक्षरे/स्पेस/मराठी/नुक्ते असू शकतात.";
      }
    }
    if (!formData.studentName.trim())
      newErrors.studentName = t(
        "addStudent.StudentFirstNameRequired",
        "Student name is required."
      );
    else if (!nameRegex.test(formData.studentName)) {
      if (userLanguage === "mr") {
        newErrors.studentName =
          "नावात फक्त अक्षरे/स्पेस/मराठी/नुक्ते असू शकतात.";
      }
    }
    if (!formData.fatherName.trim())
      newErrors.fatherName = t(
        "addStudent.StudentFatherNameRequired",
        "Father's name is required."
      );
    else if (!nameRegex.test(formData.fatherName))
      if (userLanguage === "mr") {
        newErrors.fatherName =
          "नावात फक्त अक्षरे/स्पेस/मराठी/नुक्ते असू शकतात.";
      }
    if (!formData.motherName.trim())
      newErrors.motherName = t(
        "addStudent.StudentMotherNameIfNotAvailable",
        "Mother's name is required. If mother's name is not available, type \"-\" character."
      );

    if (!formData.nationality.trim())
      newErrors.nationality = t(
        "addStudent.StudentNationalityRequired",
        "Nationality is required."
      );
    if (!formData.motherTongue.trim())
      newErrors.motherTongue = t(
        "addStudent.StudentMotherTongueRequired",
        "Mother tongue is required."
      );
    if (!formData.religion.trim())
      newErrors.religion = t(
        "addStudent.StudentReligionRequired",
        "Religion is required."
      );
    if (!formData.caste.trim())
      newErrors.caste = t(
        "addStudent.StudentCategoryRequired",
        "Category is required."
      );
    if (!formData.dateOfBirth)
      newErrors.dateOfBirth = t(
        "addStudent.StudentDOBRequired",
        "Date of birth is required."
      );
    // dateOfBirthInWord is auto-generated or read-only

    // ** Contact Info **
    if (!formData.residentialAddress.trim())
      newErrors.residentialAddress = t(
        "addStudent.StudentAddressIfNotAvailable",
        'Residential address is required.If address is not available, type "-" character.'
      );
    if (!formData.mobileNo.trim())
      newErrors.mobileNo = t(
        "addStudent.StudentMobileRequired",
        "Mobile number is required."
      );
    else if (!mobileRegex.test(formData.mobileNo))
      newErrors.mobileNo = t(
        "addStudent.StudentMobileLength",
        "Mobile number must be 10 digits."
      );

    // ** Birth Place Info **
    if (!formData.stateOfBirth)
      newErrors.stateOfBirth = t(
        "addStudent.StudentStateRequired",
        "State selection is required."
      );
    if (!formData.districtOfBirth)
      newErrors.districtOfBirth = t(
        "addStudent.StudentDistrictRequired",
        "District selection is required."
      );
    if (!formData.tehasilOfBirth)
      newErrors.tehasilOfBirth = t(
        "addStudent.StudentTalukaRequired",
        "Taluka selection is required."
      );
    if (!formData.villageOfBirth)
      newErrors.villageOfBirth = t(
        "addStudent.StudentVillageRequired",
        "Village selection is required."
      );

    // ** Academic Info **
    if (!formData.admissionDate) {
      newErrors.admissionDate = t(
        "addStudent.StudentAdmissionDateRequired",
        "Admission date is required."
      );
    } else if (!isDateValid(formData.admissionDate)) {
      newErrors.admissionDate = t(
        "addStudent.StudentAdmissionDateValid",
        "Please select today's or a previous date."
      );
    }
    if (!formData.whichStandardAdmitted)
      newErrors.whichStandardAdmitted = t(
        "addStudent.StudentAdmissionStandardRequired",
        "Admission Standard selection is required."
      );

    // ** Additional Info **
    if (formData.adhaarNumber && !adhaarRegex.test(formData.adhaarNumber))
      newErrors.adhaarNumber = t(
        "addStudent.StudentAadhaarLength",
        "Aadhaar card number must be 12 digits."
      );
    else if (
      formData.adhaarNumber &&
      isTaken("adhaarNumber", formData.adhaarNumber)
    )
      newErrors.adhaarNumber = t(
        "addStudent.StudentAadhaarAlreadyExists",
        "This Aadhaar card number already exists."
      );

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData, students, school]);

  // --- Handle Change with Immediate Feedback ---
  const handleChange = (e) => {
    const { id, value } = e.target;
    let val = null;
    let currentErrors = { ...errors }; // Copy current errors
    delete currentErrors[id]; // Clear error for the field being changed

    // --- Update Form Data State ---
    // Special handling for date
    if (["studentName", "fatherName", "surName"].includes(id)) {
      val = value.trim();
    }

    if (userLanguage === "mr") {
      if (
        id === "studentName" ||
        id === "fatherName" ||
        id === "surName" ||
        id === "minorityInformation" ||
        id === "casteCategory" ||
        id === "ebcInformation" ||
        id === "subCast" ||
        id === "caste" ||
        id === "religion" ||
        id === "motherTongue" ||
        id === "nationality" ||
        id === "eligibleForWhichScholarship"
      ) {
        if (value && !isOnlyMarathi(value)) {
          currentErrors[id] =
            "कृपया केवळ मराठी भाषा वापरा. भाषा बदलण्यासाठी windows key + स्पेसबार दाबा";
        }
      }
    }

    if (userLanguage === "mr") {
      if (id === "motherName") {
        const marathiRegex = /^[\u0900-\u097F\s-]+$/;
        if (!marathiRegex.test(value)) {
          currentErrors[id] =
            "कृपया केवळ मराठी भाषा वापरा. भाषा बदलण्यासाठी windows key + स्पेसबार दाबा";
        }
      }
    }

    if (id === "dateOfBirth") {
      const dateInWords = getDateWords(value, userLanguage);
      setFormData((prev) => ({
        ...prev,
        dateOfBirth: value,
        dateOfBirthInWord: dateInWords,
      }));
      // Clear DOB word error if it exists
      delete currentErrors.dateOfBirthInWord;
    } else {
      // Handle all other fields
      val = val ?? value;
      setFormData((prev) => ({
        ...prev,
        [id]: val,
      }));
    }

    if (id === "admissionDate" && value) {
      if (!isDateValid(value)) {
        currentErrors.admissionDate = t(
          "addStudent.StudentAdmissionDateValid",
          "Please select today's or a previous date."
        );
      } else {
        delete currentErrors.admissionDate;
      }
    }

    // --- Immediate Validation for Specific Fields ---
    const checkUniqueness = (fieldId, fieldValue) => {
      if (!fieldValue) return false; // Skip check if value is empty
      return students.some(
        (item) =>
          item[fieldId]?.toString().trim() === fieldValue.toString().trim() &&
          item.school?.udiseNo === school
      );
    };

    // Register Number (Check uniqueness - length check is less strict here)
    if (id === "registerNumber") {
      if (value && checkUniqueness("registerNumber", value)) {
        currentErrors.registerNumber = t(
          "addStudent.RegisterNumberCheckAlreadyUsed",
          "This registration number is already in use."
        );
      }
      // Basic format check (optional immediate check)
      else if (value && /\s/.test(value)) {
        currentErrors.registerNumber = t(
          "addStudent.RegisterNumberCheckNoSpace",
          "Registration number should not contain spaces."
        );
      }
    }

    // Appar ID (Check length and uniqueness)
    if (id === "apparId") {
      if (value && value.length !== 10) {
        currentErrors.apparId = t(
          "addStudent.ApparIdCheckLength",
          "Appar ID must be 10 digits."
        );
      } else if (value && checkUniqueness("apparId", value)) {
        currentErrors.apparId = t(
          "addStudent.ApparIdCheckAlreadyExists",
          "This Appar ID already exists."
        );
      }
    }

    // Student ID (Check length and uniqueness)
    if (id === "studentId") {
      if (value && value.length !== 19) {
        currentErrors.studentId = t(
          "addStudent.StudentIdCheckLength",
          "Student ID must be 19 digits."
        );
      } else if (value && checkUniqueness("studentId", value)) {
        currentErrors.studentId = t(
          "addStudent.StudentIdCheckAlreadyExists",
          "This Student ID already exists."
        );
      }
    }

    if (id === "permanentEducationNumber") {
      if (value && value.length !== 11) {
        currentErrors.permanentEducationNumber = t(
          "addStudent.permanentEducationNumberCheckLength",
          "Permanent Education Number must be 11 digits."
        );
      } else if (value && checkUniqueness("permanentEducationNumber", value)) {
        currentErrors.permanentEducationNumber = t(
          "addStudent.permanentEducationNumberCheckAlreadyExists",
          "This Permanent Education Number already exists."
        );
      }
    }

    // Mobile No (Check length)
    if (id === "mobileNo") {
      if (value && value.length !== 10) {
        currentErrors.mobileNo = t(
          "addStudent.StudentMobileLength",
          "Mobile number must be 10 digits."
        );
      } else if (value && checkUniqueness("mobileNo", value)) {
        currentErrors.mobileNo = t(
          "addStudent.StudentMobileAlreadyExists",
          "This mobile number already exists."
        );
      }
      // You could add regex test here too for immediate feedback if desired
      // else if (value && !/^\d+$/.test(value)) {
      //    currentErrors.mobileNo = "मोबाईल नंबरमध्ये फक्त अंक असावेत.";
      // }
    }

    if (id === "dateOfBirth") {
      const birthDate = new Date(value);
      const today = new Date();
      const minBirthDate = new Date(
        today.getFullYear() - 6,
        today.getMonth(),
        today.getDate()
      );

      if (birthDate > minBirthDate) {
        currentErrors.dateOfBirth = t(
          "addSrudent.StudentMinimumAgeRequired",
          "Student's age must be at least 6 years."
        );
      } else {
        delete currentErrors.dateOfBirth;
      }
    }
    // Aadhaar No (Check length) - Optional immediate check
    if (id === "adhaarNumber") {
      if (value && value.length !== 12) {
        currentErrors.adhaarNumber = t(
          "addStudent.StudentAadhaarLength",
          "Aadhaar card number must be 12 digits."
        );
      } else if (value && checkUniqueness("adhaarNumber", value)) {
        currentErrors.adhaarNumber = t(
          "addStudent.StudentAadhaarAlreadyExists",
          "This Aadhaar card number already exists."
        );
      }
    }

    t("addStudent.", "");

    if (id === "residentialAddress") {
      const marathiRegex = /^[\u0900-\u097F\s-]+$/;
      if (value && value.length < 6) {
        currentErrors.residentialAddress = t(
          "addStudent.StudentAddressInvalid",
          "Address is invalid."
        );
      } else if (userLanguage === "mr") {
        if (!marathiRegex.test(value)) {
          currentErrors.residentialAddress =
            "कृपया केवळ मराठी भाषा वापरा. भाषा बदलण्यासाठी windows key + स्पेसबार दाबा";
        }
      }
    }

    // Update the errors state with immediate feedback
    setErrors(currentErrors);
  };

  // --- Handle Change for Combined Dropdown ---
  const handleCombinedChange = (id, value) => {
    // Clear specific error when user changes the value
    let currentErrors = { ...errors };
    delete currentErrors[id];

    if (
      id === "nationality" ||
      id === "religion" ||
      id === "caste" ||
      id === "subCast" ||
      id === "motherTongue"
    ) {
      if (userLanguage === "mr") {
        if (value && !isOnlyMarathi(value)) {
          currentErrors[id] =
            "कृपया केवळ मराठी भाषा वापरा. भाषा बदलण्यासाठी windows key + स्पेसबार दाबा";
        }
      }
    }
    setErrors(currentErrors);

    setFormData((prev) => ({ ...prev, [id]: value }));
  };

  // --- Handle Submit ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (buttonRole === "search") {
      // Check the attribute from the button
      const currentRegisterNumber = formData.registerNumber
        ? formData.registerNumber.toString().trim()
        : "";
      if (!currentRegisterNumber) {
        // माहिती शोधण्यासाठी कृपया जनरल रजिस्टर नंबर प्रविष्ट करा.
        Swal.fire(
          t("addStudent.errorHeadingAlert", "Error"),
          t(
            "addStudent.enterRagisterNumberAlert",
            "Please enter the General Register Number to search for information."
          ),
          "error"
        );
        setErrors((prev) => ({
          ...prev,
          registerNumber: t(
            "addStudent.errorSearchInfoByRagisterNumber",
            "Need to find information"
          ),
        }));
        document.getElementById("registerNumber")?.focus();
        return;
      }

      setErrors({}); // Clear previous errors

      const selectedStudent = students.find(
        (student) =>
          student.registerNumber?.toString().trim() === currentRegisterNumber
      );

      if (selectedStudent) {
        console.log(
          "Found student raw data:",
          JSON.parse(JSON.stringify(selectedStudent))
        ); // Deep copy for logging

        // Create a mutable copy to transform for the form
        const studentDataForForm = { ...selectedStudent };
        setStudentId(selectedStudent.id);
        // Extract IDs from nested objects and ensure they are strings
        studentDataForForm.stateOfBirth = selectedStudent.stateOfBirth?.id
          ? String(selectedStudent.stateOfBirth.id)
          : "";
        studentDataForForm.districtOfBirth = selectedStudent.districtOfBirth?.id
          ? String(selectedStudent.districtOfBirth.id)
          : "";
        studentDataForForm.tehasilOfBirth = selectedStudent.tehasilOfBirth?.id
          ? String(selectedStudent.tehasilOfBirth.id)
          : "";
        studentDataForForm.villageOfBirth = selectedStudent.villageOfBirth?.id
          ? String(selectedStudent.villageOfBirth.id)
          : "";

        // Handle whichStandardAdmitted - if it's an object with an id, or just a direct id or null
        if (
          selectedStudent.whichStandardAdmitted &&
          typeof selectedStudent.whichStandardAdmitted === "object" &&
          selectedStudent.whichStandardAdmitted.id
        ) {
          studentDataForForm.whichStandardAdmitted = String(
            selectedStudent.whichStandardAdmitted.id
          );
        } else if (
          selectedStudent.whichStandardAdmitted &&
          typeof selectedStudent.whichStandardAdmitted !== "object"
        ) {
          // If it's a primitive (ID)
          studentDataForForm.whichStandardAdmitted = String(
            selectedStudent.whichStandardAdmitted
          );
        } else {
          studentDataForForm.whichStandardAdmitted = ""; // If null, undefined, or an object without an id
        }

        // Ensure other direct string values are correctly assigned (they should be fine with spread)
        // Example: gender, nationality, etc.
        // studentDataForForm.gender = selectedStudent.gender || ''; // Ensure empty string if null/undefined

        // Remove the school object if it's nested and not part of flat formData structure
        if (
          studentDataForForm.school &&
          typeof studentDataForForm.school === "object"
        ) {
          delete studentDataForForm.school;
        }
        // Remove other complex objects not directly mappable to simple form fields if necessary
        // delete studentDataForForm.districtOfBirth; // We've extracted the ID
        // delete studentDataForForm.tehasilOfBirth;
        // delete studentDataForForm.villageOfBirth;
        // No, keep the transformed ones: studentDataForForm.districtOfBirth will now hold the ID string.

        console.log(
          "Populating form with (transformed data):",
          studentDataForForm
        );

        setFormData((prev) => ({
          ...initialFormData, // Reset all fields first
          registerNumber: currentRegisterNumber, // Keep the searched register number
          ...studentDataForForm, // Spread the (now flattened for IDs) student data
        }));

        // विद्यार्थ्याची माहिती फॉर्ममध्ये भरली आहे. alert
        Swal.fire(
          t("addStudent.successGetInfoHeadingAlert", "Information received"),
          t(
            "addStudent.successInfoFillupTextAlert",
            "The student's information is filled in the form."
          ),
          "success"
        );
        // The useEffects for dependent dropdowns will trigger after this state update.
      } else {
        Swal.fire(
          t("addStudent.errorHeadingAlert", "Error"),
          t(
            "addStudent.errorStudentNotFoundAlert",
            "The student with the given general register number was not found."
          ),
          "error"
        );
        setFormData((prev) => ({
          ...initialFormData,
          registerNumber: currentRegisterNumber,
        }));
        console.log(formData);

        setErrors((prev) => ({
          ...prev,
          registerNumber: t(
            "addStudent.errorStudentNotFound",
            "Student not found"
          ),
        }));
      }
      setButtonRole("");
      setButtonRole("update"); // No need to reset here, as it's set from button click
      setSubmitButtonText(
        t("addStudent.SaveUpdatedInfoBtn", "Save Updated Information")
      );
      return;
    }
    if (buttonRole === "update") {
      try {
        const payload = { ...formData, school };
        await apiService.put(`student/${studentId}`, payload);
        await apiService
          .getbyid("student/byudise/", school)
          .then((response) => setStudents(response.data));
        await Swal.fire(
          t("addStudent.success", "Successful"),
          t("addStudent.studentInfoUpdated", "Student information updated."),
          "success"
        );
        setButtonRole("");
        setSubmitButtonText(
          t("addStudent.saveButton", "Submit the registration")
        );

        sessionStorage.removeItem(STORAGE_KEY);
        setFormData((prev) => ({ ...initialFormData }));
        return;
      } catch (error) {
        console.error("Error:", error);
        let errorMsg = t(
          "addStudent.errorTextAtSubmit",
          "An error occurred while submitting the information. Please try again."
        );
        if (error.response && error.response.data) {
          // Try to extract backend error message
          const backendError =
            error.response.data.message ||
            error.response.data.error ||
            JSON.stringify(error.response.data);
          errorMsg = `${t(
            "addStudent.errorHeadingAlert",
            "Error"
          )}: ${backendError}`;
          // Map specific backend errors to form fields if possible
          if (
            typeof error.response.data === "object" &&
            error.response.data.field
          ) {
            setErrors((prev) => ({
              ...prev,
              [error.response.data.field]: backendError,
            }));
          } else if (error.response.data?.registerNumber) {
            // Example check
            setErrors((prev) => ({
              ...prev,
              registerNumber: error.response.data.registerNumber,
            }));
          }
        }
        Swal.fire(
          t("addStudent.errorHeadingAlert", "Error"),
          errorMsg,
          "error"
        );
      }
    }

    if (!validateForm()) {
      // Find the first error and scroll to it
      const firstErrorField = Object.keys(errors)[0];
      if (firstErrorField) {
        const element = document.getElementById(firstErrorField);
        element?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      console.log("Validation Failed:", errors);
      alert(
        t(
          "addStudent.errorFillUpAllFields",
          "Please fill in all required (*) information in the form and check for errors."
        )
      );
      setButtonRole("");
      return;
    }

    // --- Submit Logic ---
    const payload = { ...formData, school };

    const result = await Swal.fire({
      title: t(
        "addStudent.questionIsInfoSave",
        "Do you want to save student information?"
      ),
      icon: "question",
      showCancelButton: true,
      showDenyButton: true,
      confirmButtonText: t("addStudent.submitButton", "Save"),
      denyButtonText: t("addStudent.saveAndMoveOn", "Save and move on."),
      cancelButtonText: t("addStudent.cancleButton", "Cancle"),
    });

    if (result.isConfirmed || result.isDenied) {
      try {
        await apiService.postdata("student/", payload);

        await Swal.fire(
          t("addStudent.success", "Successful"),
          t("addStudent.studentInfoSaved", "Student information saved."),
          "success"
        );

        if (school) {
          apiService
            .getbyid("student/byudise/", school)
            .then((res) => setStudents(res.data));
        }
        sessionStorage.removeItem(STORAGE_KEY);
        setFormData(initialFormData); // Reset form
        setErrors({}); // Clear errors

        if (result.isDenied) {
          navigate("/clerk/classteacher");
        }
      } catch (error) {
        console.error("Error:", error);
        let errorMsg = t(
          "addStudent.errorTextAtSubmit",
          "An error occurred while submitting the information. Please try again."
        );
        if (error.response && error.response.data) {
          // Try to extract backend error message
          const backendError =
            error.response.data.message ||
            error.response.data.error ||
            JSON.stringify(error.response.data);
          errorMsg = `${t(
            "addStudent.errorHeadingAlert",
            "Error"
          )}: ${backendError}`;
          // Map specific backend errors to form fields if possible
          if (
            typeof error.response.data === "object" &&
            error.response.data.field
          ) {
            setErrors((prev) => ({
              ...prev,
              [error.response.data.field]: backendError,
            }));
          } else if (error.response.data?.registerNumber) {
            // Example check
            setErrors((prev) => ({
              ...prev,
              registerNumber: error.response.data.registerNumber,
            }));
          }
        }
        Swal.fire(
          t("addStudent.errorHeadingAlert", "Error"),
          errorMsg,
          "error"
        );
      }
    }
  };

  // Helper to get validation class
  const getValidationClass = (fieldName) => {
    return errors[fieldName] ? "is-invalid" : "";
  };

  // --- Render ---
  return (
    <div className="container py-3">
      <div className="row justify-content-center">
        <div className="col-lg-11">
          <div className="card shadow-sm border-0 rounded-3 overflow-hidden">
            {/* Header */}
            <div className="card-header bg-primary bg-gradient text-white p-3 position-relative">
              <div className="position-absolute top-0 end-0 m-2">
                <Next
                  classname={"btn bg-danger text-white btn-sm"}
                  path={"/clerk/list"}
                  placeholder={"X"}
                ></Next>
              </div>
              <div className="d-flex justify-content-center align-items-center">
                {/* <BiUserCircle className="fs-4 me-2" />  */}
                <BiUserPlus className="fs-2 me-2" />
                <h3 className="mb-0 text-center fw-bold fs-3 heading-font">
                  {t("addStudent.heading", "Student Registration Form")}
                </h3>
              </div>
            </div>

            {/* Form Body */}
            <div className="card-body p-4">
              {" "}
              {/* Consistent padding */}
              <form onSubmit={handleSubmit} className="fs-5" noValidate>
                {/* Section 1: Registration Information */}
                <div className="card mb-4 border-0 bg-light">
                  <div className="card-body p-3">
                    <h5 className="card-title border-bottom pb-2 mb-3 fs-5 fw-bold">
                      <BiBook className="me-2" />
                      {t("addStudent.RagisterInfo", "Registration Information")}
                    </h5>
                    <div className="row g-3">
                      <div className="col-md-4 mb-2">
                        <label
                          htmlFor="registerNumber"
                          className="form-label fw-semibold small"
                        >
                          {t("addStudent.RagisterNo", "Registration No")} *
                        </label>
                        <input
                          type="text"
                          className={`form-control form-control-sm ${getValidationClass(
                            "registerNumber"
                          )}`}
                          id="registerNumber"
                          value={formData.registerNumber}
                          onChange={handleChange}
                          required
                          placeholder={t(
                            "addStudent.RagisterNo",
                            "Registration No"
                          )}
                          aria-describedby="registerNumberError"
                        />
                        {/* Shows immediate or submit error */}
                        {errors.registerNumber && (
                          <div
                            id="registerNumberError"
                            className="invalid-feedback"
                          >
                            {errors.registerNumber}
                          </div>
                        )}
                      </div>
                      <div className="col-md-4 mb-2">
                        <label
                          htmlFor="apparId"
                          className="form-label fw-semibold small"
                        >
                          {t("addStudent.ApparId", "Appar Id")}
                        </label>
                        <input
                          type="text" // Keep as text to handle potential leading zeros input
                          inputMode="numeric" // Hint for numeric keyboard on mobile
                          className={`form-control form-control-sm ${getValidationClass(
                            "apparId"
                          )}`}
                          id="apparId"
                          value={formData.apparId}
                          onChange={handleChange}
                          maxLength={10} // Enforce max length in UI
                          placeholder={t(
                            "addStudent.ApparIdPlaceHolder",
                            "10 Digit Appar ID"
                          )}
                          aria-describedby="apparIdError"
                        />
                        {errors.apparId && (
                          <div id="apparIdError" className="invalid-feedback">
                            {errors.apparId}
                          </div>
                        )}
                      </div>
                      <div className="col-md-4 mb-2">
                        <label
                          htmlFor="studentId"
                          className="form-label fw-semibold small"
                        >
                          {t("addStudent.StudentId", "Student Id")}
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          className={`form-control form-control-sm ${getValidationClass(
                            "studentId"
                          )}`}
                          id="studentId"
                          value={formData.studentId}
                          onChange={handleChange}
                          maxLength={19}
                          placeholder={t(
                            "addStudent.StudentIdPlaceHolder",
                            "19 Digit Student ID"
                          )}
                          aria-describedby="studentIdError"
                        />
                        {errors.studentId && (
                          <div id="studentIdError" className="invalid-feedback">
                            {errors.studentId}
                          </div>
                        )}
                      </div>

                      <div className="col-md-4 mb-2">
                        <label
                          htmlFor="permanentEducationNumber"
                          className="form-label fw-semibold small"
                        >
                          {t(
                            "addStudent.permanentEducationNumber",
                            "Parmanent Education No"
                          )}
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          className={`form-control form-control-sm ${getValidationClass(
                            "permanentEducationNumber"
                          )}`}
                          id="permanentEducationNumber"
                          value={formData.permanentEducationNumber}
                          onChange={handleChange}
                          placeholder={t(
                            "addStudent.permanentEducationNumberPlaceHolder",
                            "11 Digit Permanent Education Number"
                          )}
                          aria-describedby="studentIdError"
                        />
                        {errors.permanentEducationNumber && (
                          <div
                            id="permanentEducationNumber"
                            className="invalid-feedback"
                          >
                            {errors.permanentEducationNumber}
                          </div>
                        )}
                      </div>
                      <div className="col-md-4 mb-2">
                        <label
                          htmlFor="adhaarNumber"
                          className="form-label fw-semibold small"
                        >
                          {t("addStudent.AadharNo", "Aadhaar Card Number")}
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          className={`form-control form-control-sm ${getValidationClass(
                            "adhaarNumber"
                          )}`}
                          id="adhaarNumber"
                          value={formData.adhaarNumber}
                          onChange={handleChange}
                          maxLength={12}
                          placeholder={t(
                            "addStudent.AadharNoPlaceHolder",
                            "12 Digit Aadhaar Number"
                          )}
                          aria-describedby="adhaarNumberError"
                        />
                        {errors.adhaarNumber && (
                          <div
                            id="adhaarNumberError"
                            className="invalid-feedback"
                          >
                            {errors.adhaarNumber}
                          </div>
                        )}
                      </div>
                      <div className="col-md-4 mb-2">
                        <label
                          htmlFor="gender"
                          className="form-label fw-semibold small"
                        >
                          {t("addStudent.Gender", "Gender")} *
                        </label>
                        <select
                          className={`form-select form-select-sm ${getValidationClass(
                            "gender"
                          )}`}
                          id="gender"
                          value={formData.gender}
                          onChange={handleChange}
                          required
                          aria-describedby="genderError"
                        >
                          <option value="">
                            -- {t("addStudent.GenderDefaultOption", "Select")}{" "}
                            --
                          </option>
                          <option value="पुरुष">
                            {t("addStudent.GenderMaleOption", "Male")}
                          </option>
                          <option value="स्त्री">
                            {t("addStudent.GenderFemaleOption", "Female")}
                          </option>
                          <option value="इतर">
                            {t("addStudent.GenderOtherOption", "Other")}
                          </option>
                        </select>
                        {errors.gender && (
                          <div id="genderError" className="invalid-feedback">
                            {errors.gender}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 2: Personal Information */}
                <div className="card mb-4 border-0 bg-light">
                  <div className="card-body p-3">
                    <h5 className="card-title border-bottom pb-2 mb-3 fs-5 fw-bold">
                      <BiUserCircle className="me-2" />
                      {t("addStudent.personalInfo", "Personal Information")}
                    </h5>
                    <div className="row g-3">
                      {/* Name Fields */}
                      <div className="col-md-3 mb-2">
                        <label
                          htmlFor="studentName"
                          className="form-label fw-semibold small"
                        >
                          {t("addStudent.StudentName", "Student Name")} *
                        </label>
                        <input
                          type="text"
                          className={`form-control form-control-sm ${getValidationClass(
                            "studentName"
                          )}`}
                          id="studentName"
                          value={formData.studentName}
                          onChange={handleChange}
                          required
                          placeholder={t(
                            "addStudent.StudentName",
                            "Student Name"
                          )}
                          aria-describedby="studentNameError"
                        />
                        {errors.studentName && (
                          <div
                            id="studentNameError"
                            className="invalid-feedback"
                          >
                            {errors.studentName}
                          </div>
                        )}
                      </div>
                      <div className="col-md-3 mb-2">
                        <label
                          htmlFor="fatherName"
                          className="form-label fw-semibold small"
                        >
                          {t("addStudent.FatherName", "Father Name")} *
                        </label>
                        <input
                          type="text"
                          className={`form-control form-control-sm ${getValidationClass(
                            "fatherName"
                          )}`}
                          id="fatherName"
                          value={formData.fatherName}
                          onChange={handleChange}
                          required
                          placeholder={t(
                            "addStudent.FatherName",
                            "Father Name"
                          )}
                          aria-describedby="fatherNameError"
                        />
                        {errors.fatherName && (
                          <div
                            id="fatherNameError"
                            className="invalid-feedback"
                          >
                            {errors.fatherName}
                          </div>
                        )}
                      </div>
                      <div className="col-md-3 mb-2">
                        <label
                          htmlFor="surName"
                          className="form-label fw-semibold small"
                        >
                          {t("addStudent.SurName", "Surname")} *
                        </label>
                        <input
                          type="text"
                          className={`form-control form-control-sm ${getValidationClass(
                            "surName"
                          )}`}
                          id="surName"
                          value={formData.surName}
                          onChange={handleChange}
                          required
                          placeholder={t("addStudent.SurName", "Surname")}
                          aria-describedby="surNameError"
                        />
                        {errors.surName && (
                          <div id="surNameError" className="invalid-feedback">
                            {errors.surName}
                          </div>
                        )}
                      </div>
                      <div className="col-md-3 mb-2">
                        <label
                          htmlFor="motherName"
                          className="form-label fw-semibold small"
                        >
                          {t("addStudent.MotherName", "Mother Name")} *
                          <span style={{ fontSize: "7px" }}>
                            (
                            {t("addStudent.MotherNameNote", 'If not, use "-".')}
                            )
                          </span>
                        </label>
                        <input
                          type="text"
                          className={`form-control form-control-sm ${getValidationClass(
                            "motherName"
                          )}`}
                          id="motherName"
                          value={formData.motherName}
                          onChange={handleChange}
                          required
                          placeholder={t(
                            "addStudent.MotherName",
                            "Mother Name"
                          )}
                          aria-describedby="motherNameError"
                        />
                        {errors.motherName && (
                          <div
                            id="motherNameError"
                            className="invalid-feedback"
                          >
                            {errors.motherName}
                          </div>
                        )}
                      </div>
                      <CombinedDropdownInput
                        id="nationality"
                        label={t("addStudent.Nationality", "Nationality")}
                        value={formData.nationality}
                        onChange={handleCombinedChange}
                        required={true}
                        options={[t("addStudent.NationalityOption", "Indian")]}
                        error={errors.nationality}
                        validationClass={getValidationClass("nationality")}
                        className="col-md-3"
                      />
                      <CombinedDropdownInput
                        id="motherTongue"
                        label={t("addStudent.MotherTongue", "Mother Tongue")}
                        value={formData.motherTongue}
                        onChange={handleCombinedChange}
                        required={true}
                        options={[
                          t("addStudent.MotherTongueOptionHindi", "Hindi"),
                          t("addStudent.MotherTongueOptionMarathi", "Marathi"),
                          t("addStudent.MotherTongueOptionUrdu", "Urdu"),
                        ]}
                        error={errors.motherTongue}
                        validationClass={getValidationClass("motherTongue")}
                        className="col-md-3"
                      />
                      <CombinedDropdownInput
                        id="religion"
                        label={t("addStudent.Religion", "Religion")}
                        value={formData.religion}
                        onChange={handleCombinedChange}
                        required={true}
                        options={[
                          t("addStudent.ReligionOptionHindu", "Hindu"),
                          t("addStudent.ReligionOptionMuslim", "Muslim"),
                          t("addStudent.ReligionOptionChristian", "Christian"),
                          t("addStudent.ReligionOptionBuddhist", "Buddhist"),
                          t("addStudent.ReligionOptionJain", "Jain"),
                        ]}
                        error={errors.religion}
                        validationClass={getValidationClass("religion")}
                        className="col-md-3"
                      />
                      <CombinedDropdownInput
                        id="caste"
                        label={t("addStudent.Caste", "Caste")}
                        value={formData.caste}
                        onChange={handleCombinedChange}
                        required={true}
                        options={casteOptions}
                        error={errors.caste}
                        validationClass={getValidationClass("caste")}
                        className="col-md-3"
                      />

                      <div className="col-md-3 mb-2">
                        <label
                          htmlFor="subCast"
                          className="form-label fw-semibold small"
                        >
                          {t("addStudent.SubCast", "Sub Cast")}
                        </label>
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          id="subCast"
                          value={formData.subCast}
                          onChange={handleChange}
                          placeholder={t("addStudent.SubCast", "Sub Cast")}
                          aria-describedby="subCastError"
                        />
                        {errors.subCast && (
                          <div id="subCastError" className="invalid-feedback">
                            {errors.subCast}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 3: Birth Place Information */}
                <div className="card mb-4 border-0 bg-light">
                  <div className="card-body p-3">
                    <h5 className="card-title border-bottom pb-2 mb-3 fs-5 fw-bold">
                      <BiMap className="me-2" />
                      {t("addStudent.BirthPlaceInfo", "Birthplace Information")}
                    </h5>
                    <div className="row g-3">
                      <div className="col-md-6 mb-2">
                        <label
                          htmlFor="birthPlace"
                          className="form-label fw-semibold small"
                        >
                          {t("addStudent.BirthPlace", "Birth Place")} *
                        </label>

                        <Autocomplete
                          id="birthPlace"
                          options={birthPlaces}
                          getOptionLabel={(option) =>
                            language === "mr"
                              ? option.birthPlaceNameMr
                              : option.birthPlaceNameEn
                          }
                          value={
                            birthPlaces.find(
                              (b) =>
                                b.id.toString() ===
                                formData.birthPlace.toString()
                            ) || null
                          }
                          onChange={(event, newValue) => {
                            // remove error when user selects
                            let currentErrors = { ...errors };
                            delete currentErrors.birthPlace;
                            setErrors(currentErrors);

                            setFormData((prev) => ({
                              ...prev,
                              birthPlace: newValue
                                ? newValue.id.toString()
                                : "",
                            }));
                          }}
                          renderInput={(params) => (
                            <TextField
                              {...params}
                              size="small"
                              placeholder={t(
                                "addStudent.SelectBirthPlace",
                                "Select Birth Place"
                              )}
                              className={getValidationClass("birthPlace")}
                              error={!!errors.birthPlace}
                              helperText={errors.birthPlace}
                              InputProps={{
                                ...params.InputProps,
                                endAdornment: (
                                  <>
                                    {/* Your Add Button */}
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-outline-primary me-1"
                                      onClick={() => setShowAddModal(true)}
                                      style={{
                                        padding: "2px 6px",
                                        fontSize: "12px",
                                      }}
                                    >
                                      + Add
                                    </button>

                                    {params.InputProps.endAdornment}
                                  </>
                                ),
                              }}
                            />
                          )}
                          isOptionEqualToValue={(option, value) =>
                            option.id.toString() === value?.id?.toString()
                          }
                        />
                      </div>

                      <div className="col-md-6 mb-2">
                        <label
                          htmlFor="stateOfBirth"
                          className="form-label fw-semibold small"
                        >
                          {t("addStudent.State", "State")} *
                        </label>

                        <Autocomplete
                          id="stateOfBirth"
                          options={states}
                          getOptionLabel={(option) =>
                            language === "mr"
                              ? option.stateNameMr
                              : option.stateNameEn
                          }
                          value={
                            states.find(
                              (s) =>
                                s.id.toString() ===
                                formData.stateOfBirth.toString()
                            ) || null
                          }
                          onChange={(event, newValue) => {
                            // Clear specific error when user changes the value
                            let currentErrors = { ...errors };
                            delete currentErrors.stateOfBirth;
                            setErrors(currentErrors);

                            // Update form data with the selected state ID
                            setFormData((prev) => ({
                              ...prev,
                              stateOfBirth: newValue
                                ? newValue.id.toString()
                                : "",
                              // Clear dependent fields when state changes
                              districtOfBirth: "",
                              tehasilOfBirth: "",
                              villageOfBirth: "",
                            }));
                          }}
                          renderInput={(params) => (
                            <TextField
                              {...params}
                              size="small"
                              className={getValidationClass("stateOfBirth")}
                              placeholder={t(
                                "addStudent.SelectState",
                                "Select State"
                              )}
                              error={!!errors.stateOfBirth}
                              helperText={errors.stateOfBirth}
                              InputProps={{
                                ...params.InputProps,
                                endAdornment: (
                                  <>
                                    {/* Your Add Button */}
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-outline-primary me-1"
                                      onClick={() => setShowStateModal(true)}
                                      style={{
                                        padding: "2px 6px",
                                        fontSize: "12px",
                                      }}
                                    >
                                      + Add
                                    </button>

                                    {params.InputProps.endAdornment}
                                  </>
                                ),
                              }}
                            />
                          )}
                          isOptionEqualToValue={(option, value) =>
                            option.id.toString() === value?.id?.toString()
                          }
                        />
                      </div>
                      <div className="col-md-4 mb-2">
                        <label
                          htmlFor="districtOfBirth"
                          className="form-label fw-semibold small"
                        >
                          {t("addStudent.District", "District")} *
                        </label>

                        <Autocomplete
                          id="districtOfBirth"
                          options={filterdistrict}
                          getOptionLabel={(option) =>
                            language === "mr"
                              ? option.districtNameMr
                              : option.districtNameEn
                          }
                          value={
                            filterdistrict.find(
                              (d) =>
                                d.id.toString() ===
                                formData.districtOfBirth.toString()
                            ) || null
                          }
                          onChange={(event, newValue) => {
                            // Clear specific error when user changes the value
                            let currentErrors = { ...errors };
                            delete currentErrors.districtOfBirth;
                            setErrors(currentErrors);

                            // Update form data with the selected district ID
                            setFormData((prev) => ({
                              ...prev,
                              districtOfBirth: newValue
                                ? newValue.id.toString()
                                : "",
                              // Clear dependent fields when district changes
                              tehasilOfBirth: "",
                              villageOfBirth: "",
                            }));
                          }}
                          disabled={
                            !formData.stateOfBirth ||
                            filterdistrict.length === 0
                          }
                          renderInput={(params) => (
                            <TextField
                              {...params}
                              size="small"
                              className={getValidationClass("districtOfBirth")}
                              placeholder={t(
                                "addStudent.SelectDistrict",
                                "Select District"
                              )}
                              error={!!errors.districtOfBirth}
                              helperText={errors.districtOfBirth}
                              InputProps={{
                                ...params.InputProps,
                                endAdornment: (
                                  <>
                                    {/* Your Add Button */}
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-outline-primary me-1"
                                      onClick={() => setShowDistrictModal(true)}
                                      style={{
                                        padding: "2px 6px",
                                        fontSize: "12px",
                                      }}
                                    >
                                      + Add
                                    </button>

                                    {params.InputProps.endAdornment}
                                  </>
                                ),
                              }}
                            />
                          )}
                          isOptionEqualToValue={(option, value) =>
                            option.id.toString() === value?.id?.toString()
                          }
                        />
                      </div>
                      <div className="col-md-4 mb-2">
                        <label
                          htmlFor="tehasilOfBirth"
                          className="form-label fw-semibold small"
                        >
                          {t("addStudent.Taluka", "Taluka")} *
                        </label>

                        <Autocomplete
                          id="tehasilOfBirth"
                          options={filteredTehsils}
                          getOptionLabel={(option) =>
                            language === "mr"
                              ? option.tehsilNameMr
                              : option.tehsilNameEn
                          }
                          value={
                            filteredTehsils.find(
                              (t) =>
                                t.id.toString() ===
                                formData.tehasilOfBirth.toString()
                            ) || null
                          }
                          onChange={(event, newValue) => {
                            let currentErrors = { ...errors };
                            delete currentErrors.tehasilOfBirth;
                            setErrors(currentErrors);

                            setFormData((prev) => ({
                              ...prev,
                              tehasilOfBirth: newValue
                                ? newValue.id.toString()
                                : "",
                              // Clear dependent field when tehsil changes
                              villageOfBirth: "",
                            }));
                          }}
                          disabled={
                            !formData.districtOfBirth ||
                            filteredTehsils.length === 0
                          }
                          renderInput={(params) => (
                            <TextField
                              {...params}
                              size="small"
                              className={getValidationClass("tehasilOfBirth")}
                              placeholder={t(
                                "addStudent.SelectTaluka",
                                "Select Taluka"
                              )}
                              error={!!errors.tehasilOfBirth}
                              helperText={errors.tehasilOfBirth}
                              InputProps={{
                                ...params.InputProps,
                                endAdornment: (
                                  <>
                                    {/* Your Add Button */}
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-outline-primary me-1"
                                      onClick={() => setShowTehsilModal(true)}
                                      style={{
                                        padding: "2px 6px",
                                        fontSize: "12px",
                                      }}
                                    >
                                      + Add
                                    </button>

                                    {params.InputProps.endAdornment}
                                  </>
                                ),
                              }}
                            />
                          )}
                          isOptionEqualToValue={(option, value) =>
                            option.id.toString() === value?.id?.toString()
                          }
                        />
                      </div>
                      <div className="col-md-4 mb-2">
                        <label
                          htmlFor="villageOfBirth"
                          className="form-label fw-semibold small"
                        >
                          {t("addStudent.Village", "Village")} *
                        </label>

                        <Autocomplete
                          id="villageOfBirth"
                          options={filteredVillages}
                          getOptionLabel={(option) =>
                            language === "mr"
                              ? option.villageNameMr
                              : option.villageNameEn
                          }
                          value={
                            filteredVillages.find(
                              (v) =>
                                v.id.toString() ===
                                formData.villageOfBirth.toString()
                            ) || null
                          }
                          onChange={(event, newValue) => {
                            let currentErrors = { ...errors };
                            delete currentErrors.villageOfBirth;
                            setErrors(currentErrors);

                            setFormData((prev) => ({
                              ...prev,
                              villageOfBirth: newValue
                                ? newValue.id.toString()
                                : "",
                            }));
                          }}
                          disabled={
                            !formData.tehasilOfBirth ||
                            filteredVillages.length === 0
                          }
                          renderInput={(params) => (
                            <TextField
                              {...params}
                              size="small"
                              className={getValidationClass("villageOfBirth")}
                              placeholder={t("SelectVillage", "Select Village")}
                              error={!!errors.villageOfBirth}
                              helperText={errors.villageOfBirth}
                              InputProps={{
                                ...params.InputProps,
                                endAdornment: (
                                  <>
                                    {/* Your Add Button */}
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-outline-primary me-1"
                                      onClick={() => setShowVillageModal(true)}
                                      style={{
                                        padding: "2px 6px",
                                        fontSize: "12px",
                                      }}
                                    >
                                      + Add
                                    </button>

                                    {params.InputProps.endAdornment}
                                  </>
                                ),
                              }}
                            />
                          )}
                          isOptionEqualToValue={(option, value) =>
                            option.id.toString() === value?.id?.toString()
                          }
                        />
                      </div>
                      <div className="col-md-6 mb-2">
                        <label
                          htmlFor="dateOfBirth"
                          className="form-label fw-semibold small"
                        >
                          {t("addStudent.DateOfBirth", "Date Of Birth")} *
                        </label>
                        <input
                          type="date"
                          className={`form-control form-control-sm ${getValidationClass(
                            "dateOfBirth"
                          )}`}
                          id="dateOfBirth"
                          value={formData.dateOfBirth}
                          onChange={handleChange}
                          required
                          aria-describedby="dateOfBirthError"
                        />
                        {errors.dateOfBirth && (
                          <div
                            id="dateOfBirthError"
                            className="invalid-feedback"
                          >
                            {errors.dateOfBirth}
                          </div>
                        )}
                      </div>
                      <div className="col-md-6 mb-2">
                        <label
                          htmlFor="dateOfBirthInWord"
                          className="form-label fw-semibold small"
                        >
                          {t("addStudent.DateInWords", "Date (in words)")}
                        </label>
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          id="dateOfBirthInWord"
                          value={formData.dateOfBirthInWord}
                          readOnly
                          aria-describedby="dateOfBirthInWordError"
                        />
                        {/* Readonly, so error display might not be needed unless validation changes */}
                      </div>
                    </div>
                  </div>
                </div>
                {/* Section 5: Academic Information */}
                <div className="card mb-4 border-0 bg-light">
                  <div className="card-body p-3">
                    <h5 className="card-title border-bottom pb-2 mb-3 fs-5 fw-bold">
                      <BiBook className="me-2" />
                      {t("addStudent.EducationInfo", "Educational Information")}
                    </h5>
                    <div className="row g-3">
                      <div className="col-md-4 mb-2">
                        <label
                          htmlFor="lastSchoolUdiseNo"
                          className="form-label fw-semibold small"
                        >
                          {t(
                            "addStudent.PreviousSchoolUDISE",
                            "Previous School UDISE No"
                          )}
                        </label>
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          id="lastSchoolUdiseNo"
                          value={formData.lastSchoolUdiseNo}
                          onChange={handleChange}
                          placeholder={t(
                            "addStudent.UDISENumber",
                            "UDISE Number"
                          )}
                        />
                        {/* Add validation if UDISE has specific format/length */}
                        {/* {errors.lastSchoolUdiseNo && <div id="lastSchoolUdiseNoError" className="invalid-feedback">{errors.lastSchoolUdiseNo}</div>} */}
                      </div>
                      <div className="col-md-4 mb-2">
                        <label
                          htmlFor="admissionDate"
                          className="form-label fw-semibold small"
                        >
                          {t("addStudent.AdmissionDate", "Admission Date")} *
                        </label>
                        <input
                          type="date"
                          className={`form-control form-control-sm ${getValidationClass(
                            "admissionDate"
                          )}`}
                          id="admissionDate"
                          value={formData.admissionDate}
                          onChange={handleChange}
                          required
                          aria-describedby="admissionDateError"
                        />
                        {errors.admissionDate && (
                          <div
                            id="admissionDateError"
                            className="invalid-feedback"
                          >
                            {errors.admissionDate}
                          </div>
                        )}
                      </div>
                      <div className="col-md-4 mb-2">
                        <label
                          htmlFor="whichStandardAdmitted"
                          className="form-label fw-semibold small"
                        >
                          {t("addStudent.AdmissionClass", "Admission Class")} *
                        </label>
                        <select
                          className={`form-select form-select-sm ${getValidationClass(
                            "whichStandardAdmitted"
                          )}`}
                          id="whichStandardAdmitted"
                          value={formData.whichStandardAdmitted}
                          onChange={handleChange}
                          required
                          aria-describedby="whichStandardAdmittedError"
                        >
                          <option value="">
                            -- {t("addStudent.SelectClass", "Select Class")} --
                          </option>
                          {standards.map((standard) => (
                            <option key={standard.id} value={standard.id}>
                              {standard.standard}
                            </option>
                          ))}
                        </select>
                        {errors.whichStandardAdmitted && (
                          <div
                            id="whichStandardAdmittedError"
                            className="invalid-feedback"
                          >
                            {errors.whichStandardAdmitted}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                {/* Section 6: Additional Information */}
                <div className="card mb-5 border-0 bg-light">
                  {" "}
                  {/* Added mb-5 for spacing before button */}
                  <div className="card-body p-3">
                    <h5 className="card-title border-bottom pb-2 mb-3 fs-5 fw-bold">
                      <BiInfoCircle className="me-2" />
                      {t("addStudent.ExtraInfo", "Additional Information")}
                    </h5>
                    <div className="row g-3">
                      {/* Combined dropdowns for optional fields */}
                      <CombinedDropdownInput
                        id="ebcInformation"
                        label={t("addStudent.EBCInfo", "EBC Information")}
                        value={formData.ebcInformation}
                        onChange={handleCombinedChange}
                        required={false}
                        options={[
                          "PAY",
                          "BCF",
                          "E.B.C.",
                          "E.B.C.BC",
                          "P.T.",
                          "M.T.",
                        ]}
                      />
                      <CombinedDropdownInput
                        id="casteCategory"
                        label={t("addStudent.CasteCategory", "Caste Category")}
                        value={formData.casteCategory}
                        onChange={handleCombinedChange}
                        required={false}
                        options={[
                          "GENERAL",
                          "S.C.",
                          "S.T.",
                          "VJ(A)",
                          "N.T.(B)",
                          "N.T.(C)",
                          "N.T.(D)",
                          "O.B.C.",
                          "S.B.C.",
                          "ESBC",
                        ]}
                      />
                      <CombinedDropdownInput
                        id="minorityInformation"
                        label={t(
                          "addStudent.MinorityInfo",
                          "Minority Information"
                        )}
                        value={formData.minorityInformation}
                        onChange={handleCombinedChange}
                        required={false}
                        options={[
                          "Non Minority",
                          "Jain Minority",
                          "MinorityMuslim Minority",
                          "Boudha Minority",
                        ]}
                      />

                      <div>
                        <label
                          htmlFor="eligibleForWhichScholarship"
                          className="form-label fw-semibold small"
                        >
                          {t(
                            "addStudent.eligibleForWhichScholarship",
                            "Eligible For Which Scholarship"
                          )}{" "}
                        </label>
                        <input
                          type="text"
                          className={`form-control form-control-sm ${getValidationClass(
                            "eligibleForWhichScholarship"
                          )}`}
                          id="eligibleForWhichScholarship"
                          value={formData.eligibleForWhichScholarship}
                          onChange={handleChange}
                          required
                          placeholder={t(
                            "addStudent.eligibleForWhichScholarship",
                            "Eligible For Which Scholarship"
                          )}
                          aria-describedby="eligibleForWhichScholarshipError"
                        />
                        {errors.eligibleForWhichScholarship && (
                          <div
                            id="eligibleForWhichScholarshipError"
                            className="invalid-feedback"
                          >
                            {errors.eligibleForWhichScholarship}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                {/* Section 4: Contact Information */}
                <div className="card mb-4 border-0 bg-light">
                  <div className="card-body p-3">
                    <h5 className="card-title border-bottom pb-2 mb-3 fs-5 fw-bold">
                      <BiHome className="me-2" />
                      {t("addStudent.ContactInfo", "Contact Information")}
                    </h5>
                    <div className="row g-3">
                      <div className="col-md-6 mb-2">
                        <label
                          htmlFor="residentialAddress"
                          className="form-label fw-semibold small"
                        >
                          {t(
                            "addStudent.ResidentialAddress",
                            "Residential Address"
                          )}
                          <span style={{ fontSize: "7px" }}>
                            {t(
                              "addStudent.EnterDashIfNotAvailable",
                              '(Enter "-" if not available)'
                            )}
                          </span>
                        </label>
                        <textarea
                          className={`form-control form-control-sm ${getValidationClass(
                            "residentialAddress"
                          )}`}
                          id="residentialAddress"
                          value={formData.residentialAddress}
                          onChange={handleChange}
                          required
                          rows={3}
                          placeholder={t(
                            "addStudent.FullAddress",
                            "Full Address"
                          )}
                          aria-describedby="residentialAddressError"
                        />
                        {errors.residentialAddress && (
                          <div
                            id="residentialAddressError"
                            className="invalid-feedback"
                          >
                            {errors.residentialAddress}
                          </div>
                        )}
                      </div>
                      <div className="col-md-6 mb-2">
                        <label
                          htmlFor="mobileNo"
                          className="form-label fw-semibold small"
                        >
                          {t("addStudent.MobileNumber", "Mobile Number")}
                        </label>
                        <input
                          type="tel" // Use tel type for semantics
                          inputMode="numeric" // Hint numeric keyboard
                          className={`form-control form-control-sm ${getValidationClass(
                            "mobileNo"
                          )}`}
                          id="mobileNo"
                          value={formData.mobileNo}
                          onChange={handleChange}
                          required
                          maxLength={10} // Enforce UI max length
                          placeholder={t(
                            "addStudent.Enter10DigitNumber",
                            "Enter 10 digit number"
                          )}
                          aria-describedby="mobileNoError"
                        />
                        {errors.mobileNo ? (
                          <div id="mobileNoError" className="invalid-feedback">
                            {errors.mobileNo}
                          </div>
                        ) : (
                          <small className="text-muted d-block mt-1">
                            {t(
                              "addStudent.Enter10DigitMobile",
                              "Enter 10 digit mobile number"
                            )}
                          </small>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                {/* Submit Button */}
                <div className="d-flex justify-content-center mt-4 gap-5">
                  <button
                    type="submit"
                    className="btn btn-primary btn-lg px-5 py-2 rounded-pill shadow-sm"
                  >
                    <i className="bi bi-check-circle me-2"></i>
                    {buttonRole === "update"
                      ? t(
                          "addStudent.SaveUpdatedInfoBtn",
                          "Save Updated Information"
                        )
                      : t(
                          "addStudent.SubmitRegistrationBtn",
                          "Submit Registration"
                        )}
                  </button>
                  <button
                    type="submit"
                    className="btn btn-secondary btn-lg px-5 py-2 rounded-pill shadow-sm"
                    onClick={() => {
                      setButtonRole("search");
                    }}
                  >
                    <BiSearch />
                    {t("addStudent.SearchAndEditBtn", "Search and Edit")}
                  </button>
                  {/* <Next classname={'btn btn-success btn-lg px-5 py-2 rounded-pill shadow-sm'} path={'/clerk/classteacher'} placeholder={'पुढे चला'}></Next> */}
                  <span
                    className="btn btn-danger btn-lg px-5 py-2 rounded-pill shadow-sm"
                    onClick={() => {
                      sessionStorage.removeItem(STORAGE_KEY);
                      setFormData((prev) => ({ ...initialFormData }));
                    }}
                  >
                    <BiReset />
                  </span>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
      <AddBirthPlaceModal
        show={showAddModal}
        handleClose={() => setShowAddModal(false)}
        onSuccess={handleAddSuccess}
        allBithPlace={birthPlaces}
      />

      <StateModal
        show={showStateModal}
        onClose={() => setShowStateModal(false)}
        onSave={async (data) => {
          await apiService.postdata("state/", data);
          const response = await apiService.getdata("state/");
          setStates(response.data);
          Swal.fire("Saved!");
        }}
      />

      <DistrictModal
        show={showDistrictModal}
        onClose={() => setShowDistrictModal(false)}
        onSave={async (data) => {
          await apiService.postdata("district/", data);
          const response = await apiService.getdata("district/");
          setDistricts(response.data);
          Swal.fire("Saved!");
        }}
        allStates={states}
        districtData={districts}
      />

      <TehsilModal
        show={showTehsilModal}
        onClose={() => setShowTehsilModal(false)}
        onSave={async (data) => {
          await apiService.postdata("tehsil/", data);
          const response = await apiService.getdata("tehsil/");
          setTehsils(response.data);
          Swal.fire("Saved!");
        }}
        allDistricts={districts}
        tehsilData={tehsils}
      />

      <VillageOrCityModal
        show={showVillageModal}
        onClose={() => setShowVillageModal(false)}
        onSave={async (data) => {
          await apiService.postdata("village/", data);
          const response = await apiService.getdata("village/");
          setVillages(response.data);
          Swal.fire("Saved!");
          // call refresh if needed
        }}
      />
    </div>
  );
}

export default AddStudent;
