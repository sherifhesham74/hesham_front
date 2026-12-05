import React from "react";
import { Container } from "reactstrap";
import { PhoneIcon } from "../icons";
import PhoneChooser from "../PhoneChooser";

/* Hero — static, no carousel. The old react-slick carousel used dead
   Facebook CDN backgrounds (no image ever decoded) and its Next/Prev
   arrows did nothing. A single gradient hero with the real scales logo
   replaces it. Same text and phone link, nothing invented. */

export default function CarSlider() {
  return (
    <section className="hero">
      <div className="hero__glow" aria-hidden="true" />
      <Container>
        <div className="hero__content">
          <img
            src="/logoo.png"
            alt="ميزان العدالة — شعار مكتب هشام سلطان"
            className="hero__logo"
          />
          <h1 className="hero__title">الاستاذ / هشام سلطان</h1>
          <h2 className="hero__subtitle">المحامي بالنقض</h2>
          <span className="hero__rule" aria-hidden="true" />
          <PhoneChooser className="btn reserve__btn hero__cta">
            <PhoneIcon size={20} /> رقم الهاتف
          </PhoneChooser>
        </div>
      </Container>
    </section>
  );
}
