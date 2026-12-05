import Card from "react-bootstrap/Card";
import React, { useEffect, useState } from "react";
import "../../css/dashboard_page/admin.css";
import api, { resolveImage } from "../../api";
import { NavLink, useParams } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { DownloadIcon, TrashIcon } from "../icons";
import ConfirmDialog from "../ConfirmDialog";
/** احكام النقض    */



export function Admin2() {
  let baseURL1 = "/usedcars";
  let [newcars, setnewcars] = useState([]);
  let [usedcars, setusedcars] = useState([]);
  let [cars, setcars] = useState([]);
  let navigate = useNavigate();
  let { id } = useParams();
  const [searchQuery, setSearchQuery] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);

  // const filteredCars = newcars.filter((car) => {
  //   return car.owner._id === id;
  // });
  useEffect(() => {
    api
      .get(baseURL1)
      .then((response) => {
        setnewcars(Array.isArray(response.data) ? response.data : []);
        console.log(response.data);
        // console.log(response.data[0].image[0]);
      })
      .catch((error) => {
        console.log(error);
      });
    // api
    //   .get(baseURL1)
    //   .then((response) => {
    //     setusedcars(response.data);
    //     console.log(response.data);
    //     console.log(response.data[0].image[0]);
    //   })
    //   .catch((error) => {
    //     console.log(error);
    //   });
  }, []);
  useEffect(() => {
    let x = [...newcars, ...usedcars];
    setcars(x);
  }, [newcars, usedcars]);

  const addCar = () => {
    navigate(id ? `/add-file/${id}` : "/add-file");
  };

  const deleteCar = (carId) => {
    // api
    //   .delete(`${baseURL}/${carId}`)
    //   .then((res) => {})
    //   .catch((err) => {
    //     console.log(err);
    //   });

    api
      .delete(`${baseURL1}/${carId}`)
      .then((res) => {})
      .catch((err) => {
        console.log(err);
      });

    const restCars = cars.filter((car) => {
      return car._id !== carId;
    });

    setcars(restCars);
    window.location.reload();
  };

  // const editCar = (carId) => {};

  const formatDate = (value) => {
    if (!value) return "—";
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) return d.toLocaleDateString("ar-EG");
    return String(value);
  };

  const query = searchQuery.trim().toLowerCase();
  let filteredCars = cars.filter((car) => {
    const ownerId =
      car.owner && typeof car.owner === "object" ? car.owner._id : car.owner;
    if (id && ownerId !== id) return false;
    if (!query) return true;
    const haystack = [
      car.name,
      car.model,
      car.color,
      car.shopName,
      car.owner && typeof car.owner === "object"
        ? car.owner.shopName || car.owner.name
        : "",
      car.price ? String(car.price) : "",
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(query);
  });
  return (
    <section>
      <div class="container-xl">
        <div class="table-responsive">
          <div class="table-wrapper">
            <div class="table-title m-5">
              <div class="row">
                <div class="col-sm-10">
                  <div class="btns mt-1 mb-5 d-flex justify-content-center filter-buttons">
                    <h4 className="manage-car">
                      <b className="d-flex justify-content-center align-items-center mt-3 mr-5">
                        احكام النقض
                      </b>
                    </h4>
                  
                  </div>
                </div>
                {/* <div class="col-sm-2"> */}
                <button class="button addd-btn" onClick={addCar}>
                  <strong> اضافة ملف جديد </strong>
                </button>
                {/* </div> */}
              </div>
            </div>
            <div className="search-bar">
              <input
                type="text"
                placeholder="ابحث…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            {filteredCars.length > 0 && (
              <table class="table-fill mb-5">
                <thead>
                  <tr class="table-r">
                    <th className="wwww">تحميل الملف</th>
                    {/* <th className="wwww">MODEL</th> */}
                    {/* <th className="wwww">TRANSMISSION</th> */}
                    <th className="wwww">التاريخ</th>
                    {/* <th className="wwww">MOTOR</th> */}
                    <th className="wwww">الحالة</th>
                    <th className="wwww">حذف</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCars.map((car) => {
                    return (
                      <tr class="center-align car-row">
                        <td className="table-info" data-label="تحميل الملف">
                          {/* <img src={`${car.image[0]}`} /> */}
  <a className="mo" href={resolveImage(car.image)} target={"_blank"} rel="noreferrer">
                            <DownloadIcon size={18} /> تحميل
                          </a>                        </td>
                        <td className="table-info text-center" data-label="التاريخ">
                          <strong className="car-var">{formatDate(car.price)}</strong>
                        </td>
                        <td className="table-info text-center" data-label="الحالة">
                          <strong className="car-var">{car.color || "—"}</strong>
                        </td>
                        <td className="table-info text-center" data-label="حذف">
                          <button
                            class="button cancel-btn"
                            onClick={() => setPendingDelete(car)}
                          >
                            <TrashIcon size={18} /> حذف
                          </button>
                          
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
            {filteredCars.length === 0 && (<div className="admin-notice">{searchQuery ? "لا توجد نتائج مطابقة لبحثك" : "لا توجد أحكام نقض بعد"}</div>)}
          </div>
        </div>
      </div>
      <ConfirmDialog
        open={pendingDelete !== null}
        itemLabel={
          pendingDelete ? pendingDelete.name || pendingDelete.color || "" : ""
        }
        onConfirm={() => {
          if (pendingDelete) deleteCar(pendingDelete._id);
          setPendingDelete(null);
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </section>
  );
}
