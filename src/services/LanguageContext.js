import React, { createContext, useState, useContext, useCallback, useRef } from 'react';
import axios from 'axios';

const LanguageContext = createContext();

export const useLanguage = () => useContext(LanguageContext);

export const LanguageProvider = ({ children }) => {
    const [language, setLanguage] = useState('en');
    const [translations, setTranslations] = useState({});
    const [loading, setLoading] = useState(false);
    const loadingRef = useRef(false); // Prevent multiple calls

    const loadTranslations = useCallback(async (lang) => {
        if (!lang || loadingRef.current) return;
        
        loadingRef.current = true;
        setLoading(true);
        
        try {
            const response = await axios.get(
                `http://localhost:8081/api/translations/${lang}`
            )
            setTranslations(response.data);
            console.log('Loaded translations for', lang, ':', response.data);
        } catch (error) {
            console.error('Error loading translations:', error);
        } finally {
            setLoading(false);
            loadingRef.current = false;
        }
    }, []);

    const changeLanguage = useCallback((lang) => {
        setLanguage(lang);
        sessionStorage.setItem('userLanguage', lang);
        loadTranslations(lang);
    }, [loadTranslations]);

    const initializeLanguage = useCallback((lang) => {
        const userLang = lang || sessionStorage.getItem('userLanguage') || 'en';
        setLanguage(userLang);
        loadTranslations(userLang);
    }, [loadTranslations]);

    const t = useCallback((key, fallback = key) => {
        return translations[key] || fallback;
    }, [translations]);

    return (
        <LanguageContext.Provider value={{ 
            language, 
            changeLanguage, 
            initializeLanguage,
            t, 
            loading,
            translations 
        }}>
            {children}
        </LanguageContext.Provider>
    );
};