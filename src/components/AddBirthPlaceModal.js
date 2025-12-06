import React, { useState } from "react";
import { Modal, Button, Form } from "react-bootstrap";
import apiService from "../services/api.service";
import { useLanguage } from "../services/LanguageContext";

const AddBirthPlaceModal = ({ show, handleClose, onSuccess, allBithPlace }) => {
  const [birthPlaceNameEn, setBirthPlaceNameEn] = useState("");
  const [birthPlaceNameMr, setBirthPlaceNameMr] = useState("");
  const [errors, setErrors] = useState({});
  const englishRegex = /^[A-Za-z\s]*$/;
  const marathiTypingRegex = /^[A-Za-z\u0900-\u097F\s]*$/;
  const marathiFinalRegex = /^[\u0900-\u097F\s]+$/;
  const { t } = useLanguage();

  const handleEnglishChange = async (value) => {
    if (!englishRegex.test(value)) {
      setErrors((prev) => ({
        ...prev,
        birthPlaceNameEn: t(
          "birthplace.englishAcceptError",
          "Please use English language only."
        ),
      }));
      return;
    }
    setErrors((prev) => ({ ...prev, birthPlaceNameEn: "" }));
    setBirthPlaceNameEn(value);
  };

  const handleMarathiChange = async (value) => {
    if (!marathiTypingRegex.test(value)) {
      setErrors((prev) => ({
        ...prev,
        birthPlaceNameMr: t(
          "birthplace.marathiAcceptError",
          "Please use Marathi language only."
        ),
      }));
      return;
    }

    setErrors((prev) => ({ ...prev, birthPlaceNameMr: "" }));
    setBirthPlaceNameMr(value);
  };

  const handleSubmit = async () => {
    let newErrors = {};

    if (!birthPlaceNameEn.trim()) {
      newErrors.birthPlaceNameEn = t(
        "birthplace.errorEnglishRequired",
        "Please enter Birth Place (English)."
      );
    }

    if (!birthPlaceNameMr.trim()) {
      newErrors.birthPlaceNameMr = t(
        "birthplace.errorMarathiRequired",
        "Please enter Birth Place (Marathi)."
      );
    }

    if (birthPlaceNameEn && !englishRegex.test(birthPlaceNameEn)) {
      newErrors.birthPlaceNameEn = t(
        "birthplace.englishAcceptError",
        "Please use English language only."
      );
    }

    // Marathi final validation (must be Devanagari)
    if (birthPlaceNameMr && !marathiFinalRegex.test(birthPlaceNameMr)) {
      newErrors.birthPlaceNameMr = t(
        "birthplace.marathiAcceptError",
        "Please use Marathi language only."
      );
    }

    const isDuplicate = allBithPlace.some(
      (item) =>
        item.birthPlaceNameEn?.trim()?.toLowerCase() ===
          birthPlaceNameEn?.trim()?.toLowerCase() ||
        item.birthPlaceNameMr?.trim() === birthPlaceNameMr?.trim()
    );

    if (isDuplicate) {
      newErrors.birthPlaceNameEn = t(
        "birthplace.birthPlaceExists",
        "This birth place already exists"
      );
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      const response = await apiService.post("birthPlace/", {
        birthPlaceNameEn,
        birthPlaceNameMr,
      });

      onSuccess(response.data);
      handleClose();

      setBirthPlaceNameEn("");
      setBirthPlaceNameMr("");
      setErrors({});
    } catch (error) {
      console.error("Error saving birthplace:", error);
      alert("Failed to save birthplace");
    }
  };

  return (
    <Modal show={show} onHide={handleClose} centered>
      <Modal.Header className="bg-primary bg-gradient text-white" closeButton>
        <Modal.Title>
          {t("birthplace.addBirthPlace", "Add Birth Place")}
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        <Form>
          <Form.Group className="mb-3">
            <Form.Label className="fw-semibold">
              {t("birthplace.nameEnLabel", "Birth Place Name (English)")}
            </Form.Label>

            <Form.Control
              type="text"
              value={birthPlaceNameEn}
              onChange={(e) => {
                setErrors({ ...errors, birthPlaceNameEn: "" });
                handleEnglishChange(e.target.value);
              }}
              placeholder={t(
                "birthplace.nameEnPlaceholder",
                "Enter English Name"
              )}
              isInvalid={!!errors.birthPlaceNameEn}
            />
            <Form.Control.Feedback type="invalid">
              {errors.birthPlaceNameEn}
            </Form.Control.Feedback>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label className="fw-semibold">
              {t("birthplace.nameMrLabel", "Birth Place Name (Marathi)")}
            </Form.Label>

            <Form.Control
              type="text"
              value={birthPlaceNameMr}
              onChange={(e) => {
                setErrors({ ...errors, birthPlaceNameMr: "" });
                handleMarathiChange(e.target.value);
              }}
              placeholder={t(
                "birthplace.nameMrPlaceholder",
                "Enter Marathi Name"
              )}
              isInvalid={!!errors.birthPlaceNameMr}
            />
            <Form.Control.Feedback type="invalid">
              {errors.birthPlaceNameMr}
            </Form.Control.Feedback>
          </Form.Group>
        </Form>
      </Modal.Body>

      <Modal.Footer>
        <Button variant="secondary" onClick={handleClose}>
          {t("birthplace.cancelButton", "Cancel")}
        </Button>

        <Button variant="primary" onClick={handleSubmit}>
          {t("birthplace.saveButton", "Save")}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default AddBirthPlaceModal;
