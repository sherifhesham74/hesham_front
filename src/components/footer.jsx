import React from "react";
import "../css/Footer.css";
import { ChevronIcon, PinIcon, PhoneIcon, FacebookIcon } from "./icons";
import PhoneChooser from "./PhoneChooser";
const Footer = () => {
  return (
    <footer class="section">
      <div class="container-fluid py-3 px-md-5">
        <div class="row">
          <div class="col-lg-3 col-md-6 mb-5 footer-head">
            <h4 class="text-uppercase text-light mb-4">خدماتنا</h4>
            <div class="d-flex flex-column justify-content-start">
              <a class="mb-2" href="/legislations">
                <ChevronIcon size={16} /> التشريعات
              </a>
              <a class=" mb-2" href="/principles-judgments">
                <ChevronIcon size={16} /> مبادئ و أحكام
              </a>
            </div>
          </div>

          <div class="col-lg-3 col-md-6 mb-5 footer-head">
            <h4 class="text-uppercase text-light mb-4">روابط سريعة</h4>
            <div class="d-flex flex-column justify-content-start">
              <a class="mb-2" href="/">
                <ChevronIcon size={16} /> الرئيسية
              </a>
              <a class="mb-2" href="/cassation-memos">
                <ChevronIcon size={16} /> مذكرات النقض
              </a>
              <a class="mb-2" href="/add-file">
                <ChevronIcon size={16} /> إضافة ملف
              </a>
              <a class="mb-2" href="/login">
                <ChevronIcon size={16} /> تسجيل الدخول
              </a>
            </div>
          </div>

          <div class="col-lg-3 col-md-6 mb-5 footer-head">
            <h4 class="text-uppercase text-light mb-4">معلومات</h4>
            <p class="mb-2">
              <PinIcon size={18} /> مساكن حجازي - امام محكمة شبرا الخيمة
            </p>
            <p class="mb-2">
              <PhoneChooser className="phone-chooser__footer-btn">
                <PhoneIcon size={18} /> +(20) 01000192918
              </PhoneChooser>
            </p>
          </div>
          <div class="col-lg-3 col-md-6 mb-5 footer-head">
            <h4 class="text-uppercase text-light mb-4">تابعنا</h4>
            <div class="d-flex justify-content-start">
              <a
                class="btn btn-lg btn-dark btn-lg-square me-2"
                href="https://www.facebook.com/profile.php?id=100002322911206"
                target={"_blank"}
                rel="noreferrer"
                aria-label="فيسبوك"
              >
                <FacebookIcon size={20} />
              </a>
            </div>
          </div>
        </div>
      </div>
      <div className="footer-copyright">
        © {new Date().getFullYear()} هشام سلطان | المحامي بالنقض — جميع الحقوق
        محفوظة.
      </div>
    </footer>
  );
};

export default Footer;
