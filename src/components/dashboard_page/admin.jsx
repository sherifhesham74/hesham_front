import Card from "react-bootstrap/Card";
import React, { useEffect, useState } from "react";
import "../../css/dashboard_page/admin.css";
import api, { resolveImage } from "../../api";
import { NavLink, useParams } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { DownloadIcon, TrashIcon } from "../icons";
import ConfirmDialog from "../ConfirmDialog";

/** مذكرات النقض */
export function Admin() {
  let baseURL = "/newcars";
  let baseURL1 = "/usedcars";
  let [cars, setcars] = useState([]);
  let [loading, setLoading] = useState(true);
  let [loadError, setLoadError] = useState("");
  let navigate = useNavigate();
  let { id } = useParams();
  const [searchQuery, setSearchQuery] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);

  // Fetch BOTH sources: مذكرات النقض are stored in /newcars and /usedcars.
  // Previously only /newcars was fetched, so memos saved as "used" never appeared.
  useEffect(() => {
    setLoading(true);
    setLoadError("");
    Promise.allSettled([api.get(baseURL), api.get(baseURL1)])
      .then(([newRes, usedRes]) => {
        const newCars =
          newRes.status === "fulfilled" && Array.isArray(newRes.value.data)
            ? newRes.value.data
            : [];
        const usedCars =
          usedRes.status === "fulfilled" && Array.isArray(usedRes.value.data)
            ? usedRes.value.data
            : [];
        if (newRes.status === "rejected" && usedRes.status === "rejected") {
          setLoadError(
            "تعذر تحميل المذكرات - تأكد من الاتصال بقاعدة البيانات"
          );
        }
        setcars([...newCars, ...usedCars]);
      })
      .catch(() => {
        setLoadError("تعذر تحميل المذكرات - تأكد من الاتصال بقاعدة البيانات");
      })
      .finally(() => setLoading(false));
  }, []);

  const addCar = () => {
    // /admin has no :id, so /dashboard/${id} used to become /dashboard/undefined.
    navigate(id ? `/add-file/${id}` : "/add-file");
  };

  const deleteCar = (carId) => {
    Promise.allSettled([
      api.delete(`${baseURL}/${carId}`),
      api.delete(`${baseURL1}/${carId}`),
    ]).then(() => {
      setcars((prev) => prev.filter((car) => car._id !== carId));
    });
  };

  const formatDate = (value) => {
    if (!value) return "—";
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) return d.toLocaleDateString("ar-EG");
    return String(value);
  };

  // Show ALL memos when there is no :id in the route (plain /admin).
  // Previously the filter required car.owner._id === undefined, which is
  // never true, so the table was always empty.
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
                        مذكرات النقض
                      </b>
                    </h4>
                  </div>
                </div>
                <button class="button addd-btn" onClick={addCar}>
                  <strong> اضافة ملف جديد </strong>
                </button>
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
            {loading && <div className="admin-notice">جاري تحميل المذكرات...</div>}
            {!loading && loadError && <div className="admin-notice">{loadError}</div>}
            {!loading && !loadError && filteredCars.length > 0 && (
              <table class="table-fill mb-5">
                <thead>
                  <tr class="table-r">
                    <th className="wwww">تحميل الملف</th>
                    <th className="wwww">التاريخ</th>
                    <th className="wwww">الحالة</th>
                    <th className="wwww">حذف</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCars.map((car) => {
                    const fileUrl = resolveImage(car.image);
                    return (
                      <tr class="center-align car-row" key={car._id}>
                        <td className="table-info" data-label="تحميل الملف">
                          {fileUrl ? (
                            <a className="mo" href={fileUrl} target={"_blank"} rel="noreferrer">
                              <DownloadIcon size={18} /> تحميل
                            </a>
                          ) : (
                            "—"
                          )}
                        </td>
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
            {!loading && !loadError && filteredCars.length === 0 && (
              <div className="admin-notice">
                {searchQuery
                  ? "لا توجد نتائج مطابقة لبحثك"
                  : "لا توجد مذكرات نقض بعد"}
              </div>
            )}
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
