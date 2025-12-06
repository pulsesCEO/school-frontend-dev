// SchoolDetailsOverlay.js
import React, { useEffect, useState } from 'react';
import { Form } from 'react-bootstrap';
import '../styling/SchoolDetailsOverlay.css'; // Import the CSS
import apiService from '../services/api.service';



const SchoolDetailsOverlay = ({ school, onClose, isOpen }) => {
const [moduleId, setModuleId] = useState(null);
    const [currentLanguage, setCurrentLanguage] = useState('');
const [availableLanguages] = useState([
    { code: 'en', name: 'English' },
    { code: 'mr', name: 'मराठी' }
]);
useEffect(() => {
    if (school?.udiseNo || school?.id) {
        console.log(school.udiseNo,'numberr')
        fetchCurrentLanguage();
    }
}, [school]);

const fetchCurrentLanguage = async () => {
    try {
        // Changed endpoint to match your controller: /api/subscription/school/{udiseNo}/language
        const response = await apiService.getdata(`api/subscription/school/${school.udiseNo}/language`);
        
        if (response.data) {
            setCurrentLanguage(response.data.languageCode || 'en');
            // Store moduleId if you need it for updates
            setModuleId(response.data.moduleId);
        }
    } catch (error) {
        console.error("Error fetching language:", error);
        setCurrentLanguage('en'); // Default to English
    }
};
const handleLanguageChange = async (e) => {
    const newLanguage = e.target.value;
    try {
        console.log('Updating language to:', newLanguage, 'for udiseNo:', school.udiseNo);
        
        // Match the backend endpoint: /api/subscription/school/{udiseNo}/language
        const response = await apiService.putdataWithoutId(
            `api/subscription/school/${school.udiseNo}/language`,
            {
                languageCode: newLanguage,
               
            }
        );
        
        setCurrentLanguage(newLanguage);
        alert('भाषा यशस्वीरित्या अपडेट केली!');
    } catch (error) {
        console.error("Error updating language:", error);
        alert('भाषा अपडेट करण्यात अयशस्वी. कृपया पुन्हा प्रयत्न करा.');
    }
};

    useEffect(() => {
        // Prevent body scroll when overlay is open
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'auto';
        }
        // Cleanup function to restore scroll on unmount
        return () => {
            document.body.style.overflow = 'auto';
        };
    }, [isOpen]);

    useEffect(() => {
        // Optional: Close overlay with Escape key
        const handleEscKey = (event) => {
            if (event.key === 'Escape' && isOpen) {
                onClose();
            }
        };
        window.addEventListener('keydown', handleEscKey);
        return () => {
            window.removeEventListener('keydown', handleEscKey);
        };
    }, [isOpen, onClose]);


    if (!isOpen || !school) {
        return null; // Don't render anything if not open or no school data
    }

    // Optional: Close overlay if user clicks on the backdrop
    const handleBackdropClick = (event) => {
        if (event.target === event.currentTarget) { // Clicked on the backdrop itself
            onClose();
        }
    };

    // Replace the return JSX with this improved version

return (
    <>
        <div className="details-overlay-react" onClick={handleBackdropClick}>
            <div className="details-content-box-react">
                <button className="close-details-btn-react" onClick={onClose} aria-label="Close details">
                    ×
                </button>
                
                {/* School Header Section */}
                <div className="school-header-section mb-4">
                    <h2 className="school-title mb-2">{school.schoolName}</h2>
                    <span className="udise-badge">UDISE: {school.udiseNo}</span>
                </div>

                {/* School Details Grid */}
                <div className="school-details-grid">
                    <div className="detail-item">
                        <span className="detail-label">संस्थेचे नाव</span>
                        <span className="detail-value">{school.sansthaName || 'N/A'}</span>
                    </div>
                    
                    <div className="detail-item">
                        <span className="detail-label">मुख्याध्यापक</span>
                        <span className="detail-value">{school.headMasterUserName || 'N/A'}</span>
                    </div>
                    
                    <div className="detail-item">
                        <span className="detail-label">ईमेल</span>
                        <span className="detail-value">{school.schoolEmailId || 'N/A'}</span>
                    </div>
                    
                    <div className="detail-item">
                        <span className="detail-label">मोबाईल</span>
                        <span className="detail-value">{school.headMasterMobileNo || 'N/A'}</span>
                    </div>
                </div>

                {/* Language Selector Section */}
                <div className="language-selector-section">
                    <div className="section-header">
                        <svg className="language-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M5 8l6 6M4 14l6-6 2-3M2 5h12M7 2h1M22 22l-5-10-5 10M14.5 17h6"/>
                        </svg>
                        <span className="section-title">निवडलेली भाषा</span>
                    </div>
                    <Form.Group className="mb-0">
                        <Form.Select 
                            value={currentLanguage}
                            onChange={handleLanguageChange}
                            className="language-select"
                        >
                            <option value="" disabled>भाषा निवडा</option>
                            {availableLanguages.map(lang => (
                                <option key={lang.code} value={lang.code}>
                                    {lang.name}
                                </option>
                            ))}
                        </Form.Select>
                    </Form.Group>
                </div>
            </div>
        </div>
    </>
);
};

export default SchoolDetailsOverlay;