import React, { useEffect, useState } from "react";
import "../../css/home_page/cards.css";
import api, { resolveImage } from "../../api";
import { useNavigate } from "react-router-dom";
import { CreditCardIcon } from "../icons";

export function Cards() {
  let baseURL = "/newcars";
  let [cars, setcars] = useState([]);

  useEffect(() => {
    api
      .get(baseURL)
      .then((response) => {
        setcars(response.data);
      })
      .catch((error) => {
        console.log(error);
      });
  }, []);
  console.log(cars);
  let navigate = useNavigate();
  const sliderClick = (shopId) => {
    navigate(`/legislation/${shopId}`);
  };
  const shopClick = (shopId) => {
    window.open(`/carshop/${shopId}`);
  };
  return (
    <div className="featured mt-5">
      <div className="container">
        <h1 class="display-4 text-uppercase text-center featured-cars mt-5">
          Featured Cars
        </h1>
        <div className="row featured-cars-row">
          {cars.map((card) => {
            return (
              <div class="col-lg-4 col-md-6 mb-2">
                <div class="rent-item1 mb-4">
                  <img
                    class="img-fluid mb-4"
                    src={resolveImage(card.image[0])}
                    alt=""
                  />
                  <h4 class="text-uppercase mb-3 mt-3">{`${card.name} ${card.model}`}</h4>
                  <div class="d-flex justify-content-center mb-4 cardddd">
                    <div class="card-price px-2">
                      <CreditCardIcon size={18} className="text-warning me-1" />
                      <span class="font-weight-bold">EG {card.price}</span>
                    </div>
                  </div>
                  <div className="m-2">
                    <img
                      src={resolveImage(card.owner?.image)}
                      alt=""
                      width="50px"
                      class="owner-img mt-1"
                      onClick={() => shopClick(card.owner?._id)}
                    />
                  </div>
                  <a
                    class="btn btn-warning px-3 font-weight-bold mt-3"
                    href=""
                    onClick={() => sliderClick(card._id)}
                  >
                    CAR DETAILS
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
