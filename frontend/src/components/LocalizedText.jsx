import { useLanguage } from "../context/LanguageContext";

const LocalizedText = ({ children }) => {
  const { t } = useLanguage();
  return t(children);
};

export default LocalizedText;
