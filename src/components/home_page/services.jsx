import React from "react";
import "../../css/home_page/services.css";
import { Link } from "react-router-dom";
import { GlobeIcon, ScalesIcon } from "../icons";

export default function Servives() {
  return (
    <section className="services mt-5" id="services">
      <div className="container service-container">
        <h1 class="display-4 text-uppercase text-center sevice-title">
         الخدمات
        </h1>
        <div className="box-container row">
          <div className="box col-lg-4 mx-2">
            <div>
              <GlobeIcon size={28} className="service-icon" />
            </div>
            <h4 className="service-sections">مصر الرقمية</h4>
            <button className="button-5">
              <Link className="nav-link" to="https://digital.gov.eg/" target={"_blank"} rel="noreferrer">
                بوابة مصر الرقمية
              </Link>
            </button>
          </div>
          <div className="box col-lg-4 mx-2">
            <div>
              <ScalesIcon size={28} className="service-icon" />
            </div>
            <h4 className="service-sections">محكمة النقض</h4>
            <button className="button-5">
              <Link className="nav-link" to="https://www.cc.gov.eg/" target={"_blank"} rel="noreferrer">
               صفحة محكمة النقض
              </Link>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
