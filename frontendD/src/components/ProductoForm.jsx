import { useEffect, useState } from "react";
import duahnApi from "../api/DuahnApi";
import { FaTags, FaPlus } from "react-icons/fa";
import Swal from "sweetalert2";
import { Dialog, DialogPanel } from "@headlessui/react";
import { useDropzone } from "react-dropzone";

export const ProductoForm = ({ productoId, onCancel, onSave }) => {
  const [form, setForm] = useState({
    nombre: "",
    descripcion: "",
    precio: "",
   preciocomp: "", // <--- aquí
    oferta: "",
    tags: [],
    categorias: [],
    catinterna: "",
    codinterno: "",
  });
  const [categoriasAll, setCategoriasAll] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [files, setFiles] = useState([]);
  const [openUpload, setOpenUpload] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Variantes dinámicas
  const [variantes, setVariantes] = useState([]);

  // Sugerencias para autocompletado de atributos y valores
  const atributosSugeridos = ["Color", "Aroma", "Tamaño"];
  const valoresSugeridos = ["Rojo", "Azul", "Verde", "Negro", "Blanco", "Floral", "Cítrico", "Amaderado", "Dulce", "50ml", "100ml", "200ml"];

  // Dropzone config
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { "image/*": [] },
    multiple: true,
    onDrop: acceptedFiles => {
      // Inicializa principal solo en el primero si no hay ninguno
      const newFiles = acceptedFiles.map((file, idx) => ({
        file,
        principal: files.length === 0 && idx === 0 ? true : false
      }));
      setFiles(prev => [...prev, ...newFiles]);
    },
  });

  // Cargar categorías
  useEffect(() => {
    duahnApi.get("/cat/")
      .then(({ data }) => setCategoriasAll(data.categorias || []))
      .catch(() => setCategoriasAll([]));
  }, []);

  // Cargar producto si es edición
  useEffect(() => {
    if (productoId) {
      duahnApi.get(`/productos/xid/${productoId}`).then(({ data }) => {
        setForm({
          nombre: data.nombre || "",
          descripcion: data.descripcion || "",
          precio: data.precio || "",
          oferta: data.oferta || "",
          tags: data.tags || [],
          preciocomp: data.preciocomp || "",
          categorias: data.categorias ? data.categorias.map(cat => cat.id) : [],
          catinterna: data.catinterna || "",
          codinterno: data.codinterno || "",
        });
        setVariantes(data.variantes || []);
      });
    } else {
      setForm({
        nombre: "",
        descripcion: "",
        precio: "",
        oferta: "",
        preciocomp: "",
        tags: [],
        categorias: [],
        catinterna: "",
        codinterno: "",
      });
      setVariantes([]);
    }
  }, [productoId]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleTags = (e) => {
    setForm({ ...form, tags: e.target.value.split(",").map(t => t.trim()) });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (!productoId) {
        // Crear producto con imágenes
        const formData = new FormData();
        Object.entries({
          ...form,
          categorias: form.categorias,
          catinterna: form.catinterna,
          tags: Array.isArray(form.tags) ? form.tags : String(form.tags).split(",").map(t => t.trim()),
          variantes: JSON.stringify(variantes),
        }).forEach(([key, value]) => {
          formData.append(key, value);
        });
        // Agrega imágenes
        files.forEach((f, idx) => {
          formData.append("imagenes", f.file);
          formData.append(`principal_${idx}`, f.principal === true || f.principal === 'true' ? 'true' : 'false');
        });

        // Mostrar FormData por consola
        for (let pair of formData.entries()) {
          console.log(pair[0], pair[1]);
        }

        await duahnApi.post("/productos/crear", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        Swal.fire({ icon: "success", title: "Producto creado", showConfirmButton: false, timer: 1500 });
      } else {
        // Edición SIN imágenes
        const payload = {
          ...form,
          categorias: form.categorias,
          catinterna: form.catinterna,
          tags: Array.isArray(form.tags) ? form.tags : String(form.tags).split(",").map(t => t.trim()),
          variantes,
        };
        await duahnApi.put(`/productos/${productoId}`, payload);
        Swal.fire({ icon: "success", title: "Producto actualizado", showConfirmButton: false, timer: 1500 });
      }
      onSave && onSave();
    } catch (err) {
      const msg = err?.response?.data?.message || "Ocurrió un error al guardar el producto.";
      Swal.fire({ icon: "error", title: "Error al guardar", text: msg });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto mt-8 bg-gradient-to-br from-white via-blue-50 to-pink-50 rounded-3xl shadow-2xl p-6 sm:p-10 border border-blue-100">
      <h2 className="text-2xl sm:text-3xl font-extrabold text-blue-700 mb-6 text-center tracking-tight">
        {productoId ? "Editar Producto" : "Crear Producto"}
      </h2>
      {loading ? (
        <div className="text-center py-8 text-blue-500 font-semibold">Cargando...</div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-7">
          {/* Código interno solo si existe y estamos en edición */}
          {productoId && form.codinterno && (
            <div className="relative mb-4">
              <label className="block mt-1 text-gray-600 text-sm font-semibold">
                Código interno
              </label>
              <input
                type="text"
                name="codinterno"
                value={form.codinterno}
                disabled
                className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 bg-gray-100 outline-none text-gray-700"
              />
            </div>
          )}
          {/* Categoría interna */}
          <div className="relative ">
            <label className="block mt-1 text-cyan-600 text-sm font-semibold">
              Categoría interna
            </label>
            <select
              name="catinterna"
              value={form.catinterna}
              onChange={handleChange}
              className="w-full border-2 border-cyan-200 rounded-xl px-4 py-3 bg-transparent outline-none focus:border-cyan-400 transition"
              required
            >
              <option value="">Selecciona categoría interna...</option>
              {categoriasAll.map(cat => (
                <option key={cat.id} value={cat.id}>
                  {cat.nombre}
                </option>
              ))}
            </select>
          </div>
          {/* Nombre y descripción */}
          <div className="relative">
            <input
              name="nombre"
              value={form.nombre}
              onChange={handleChange}
              className="peer w-full border-2  border-blue-200 rounded-xl px-4 py-3 bg-transparent outline-none focus:border-blue-500 transition  min-h-[60px]"
              required
              autoFocus
            />
            <label className="absolute left-4 top-3 text-blue-400 transition-all peer-focus:-top-5 peer-focus:text-xs peer-focus:text-blue-600 peer-valid:-top-5 peer-valid:text-xs bg-gradient-to-r from-white via-blue-50 to-pink-50 px-1">
              Nombre
            </label>
          </div>
          <div className="relative">
            <textarea
              name="descripcion"
              value={form.descripcion}
              onChange={handleChange}
              className="peer w-full border-2 border-blue-200 rounded-xl px-4 py-3 bg-transparent outline-none focus:border-blue-500 transition min-h-[60px]"
              rows={2}
            />
            <label className="absolute left-4 top-3 text-blue-400 transition-all peer-focus:-top-5 peer-focus:text-xs peer-focus:text-blue-600 peer-valid:-top-5 peer-valid:text-xs bg-gradient-to-r from-white via-blue-50 to-pink-50 px-1">
              Descripción
            </label>
          </div>
          {/* Precio, oferta, stock */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <input
                name="precio"
                value={form.precio}
                onChange={handleChange}
                type="number"
                step="0.01"
                className="peer w-full border-2 border-blue-200 rounded-xl px-4 py-3 bg-transparent outline-none focus:border-blue-500 transition"
                required
              />
              <label className="absolute left-4 top-3 text-blue-400 transition-all peer-focus:-top-5 peer-focus:text-xs peer-focus:text-blue-600 peer-valid:-top-5 peer-valid:text-xs bg-gradient-to-r from-white via-blue-50 to-pink-50 px-1">
                Precio
              </label>
            </div>
            <div className="flex-1 relative">
              <input
                name="oferta"
                value={form.oferta}
                onChange={handleChange}
                type="number"
                step="0.01"
                className="peer w-full border-2 border-pink-200 rounded-xl px-4 py-3 bg-transparent outline-none focus:border-pink-400 transition"
              />
              <label className="absolute left-4 top-3 text-pink-400 transition-all peer-focus:-top-5 peer-focus:text-xs peer-focus:text-pink-600 peer-valid:-top-5 peer-valid:text-xs bg-gradient-to-r from-white via-blue-50 to-pink-50 px-1">
                Oferta
              </label>
            </div>
            <div className="flex-1 relative">
              <input
                name="preciocomp"
                value={form.preciocomp}
                onChange={handleChange}
                type="number"
                className="peer w-full border-2 border-green-200 rounded-xl px-4 py-3 bg-transparent outline-none focus:border-green-400 transition"
              />
              <label className="absolute left-4 top-3 text-green-400 transition-all peer-focus:-top-5 peer-focus:text-xs peer-focus:text-green-600 peer-valid:-top-5 peer-valid:text-xs bg-gradient-to-r from-white via-blue-50 to-pink-50 px-1">
                Precio de compra
              </label>
            </div>
          </div>
          {/* Tags */}
          <div className="relative">
            <input
              name="tags"
              value={form.tags.join(", ")}
              onChange={handleTags}
              className="peer w-full border-2 border-yellow-200 rounded-xl px-4 py-3 bg-transparent outline-none focus:border-yellow-400 transition"
              placeholder="Ej: anime, taza, goku"
            />
            <label className="absolute left-4 top-3 text-yellow-500 transition-all peer-focus:-top-5 peer-focus:text-xs peer-focus:text-yellow-600 peer-valid:-top-5 peer-valid:text-xs bg-gradient-to-r from-white via-blue-50 to-pink-50 px-1 flex items-center gap-1">
              <FaTags /> Tags (separados por coma)
            </label>
          </div>
          {/* Categorías seleccionadas como chips */}
          <div className="mb-2 flex flex-wrap gap-2">
            {form.categorias.map(catId => {
              const cat = categoriasAll.find(c => c.id === catId);
              if (!cat) return null;
              return (
                <span
                  key={catId}
                  className="flex items-center bg-cyan-100 text-cyan-700 px-3 py-1 rounded-full text-sm font-medium shadow"
                >
                  {cat.nombre}
                  <button
                    type="button"
                    className="ml-2 text-cyan-500 hover:text-red-500"
                    onClick={() =>
                      setForm(f => ({
                        ...f,
                        categorias: f.categorias.filter(id => id !== catId),
                      }))
                    }
                    title="Quitar"
                  >
                    ×
                  </button>
                </span>
              );
            })}
          </div>
          {/* Select para agregar más categorías */}
          <div className="relative">
            <select
              name="categorias"
              value=""
              onChange={e => {
                const id = Number(e.target.value);
                if (id && !form.categorias.includes(id)) {
                  setForm(f => ({
                    ...f,
                    categorias: [...f.categorias, id],
                  }));
                }
              }}
              className="w-full border-2 border-cyan-200 rounded-xl px-4 py-3 bg-transparent outline-none focus:border-cyan-400 transition"
            >
              <option value="">Agregar categoría...</option>
              {categoriasAll
                .filter(cat => !form.categorias.includes(cat.id))
                .map(cat => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nombre}
                  </option>
                ))}
            </select>
            <label className="block mt-1 text-cyan-600 text-sm font-semibold">
              Categorías seleccionadas (haz click en la X para quitar)
            </label>
          </div>

          {/* Variantes dinámicas con autocompletado */}
          <div className="mb-6">
            <h3 className="font-semibold mb-2">Variantes</h3>
            {variantes.map((v, idx) => (
              <div key={idx} className="flex flex-col gap-2 mb-2 bg-gray-50 p-2 rounded">
                {/* Lista de atributos de la variante */}
                {Object.entries(v.atributos || {}).length > 0 ? (
                  Object.entries(v.atributos).map(([attr, valor], i) => (
                    <div key={i} className="flex gap-2 items-center">
                      <input
                        type="text"
                        list="atributos-sugeridos"
                        placeholder="Nombre atributo (ej: Color)"
                        value={attr}
                        onChange={e => {
                          const nuevoNombre = e.target.value;
                          setVariantes(variantes =>
                            variantes.map((variante, vi) => {
                              if (vi !== idx) return variante;
                              const nuevosAtributos = { ...variante.atributos };
                              delete nuevosAtributos[attr];
                              nuevosAtributos[nuevoNombre] = valor;
                              return { ...variante, atributos: nuevosAtributos };
                            })
                          );
                        }}
                        className="border rounded px-2 py-1 w-32"
                      />
                      <datalist id="atributos-sugeridos">
                        {atributosSugeridos.map(s => (
                          <option key={s} value={s} />
                        ))}
                      </datalist>
                      <input
                        type="text"
                        list="valores-sugeridos"
                        placeholder="Valor (ej: Fucsia)"
                        value={valor}
                        onChange={e => {
                          const nuevoValor = e.target.value;
                          setVariantes(variantes =>
                            variantes.map((variante, vi) =>
                              vi === idx
                                ? { ...variante, atributos: { ...variante.atributos, [attr]: nuevoValor } }
                                : variante
                            )
                          );
                        }}
                        className="border rounded px-2 py-1 w-32"
                      />
                      <datalist id="valores-sugeridos">
                        {valoresSugeridos.map(s => (
                          <option key={s} value={s} />
                        ))}
                      </datalist>
                      <button
                        type="button"
                        className="text-red-500"
                        onClick={() =>
                          setVariantes(variantes =>
                            variantes.map((variante, vi) =>
                              vi === idx
                                ? {
                                    ...variante,
                                    atributos: Object.fromEntries(
                                      Object.entries(variante.atributos).filter(([a]) => a !== attr)
                                    ),
                                  }
                                : variante
                            )
                          )
                        }
                      >
                        Quitar
                      </button>
                    </div>
                  ))
                ) : (
                  // Mostrar input automáticamente si no hay atributos
                  <div className="flex gap-2 items-center">
                    <input
                      type="text"
                      list="atributos-sugeridos"
                      placeholder="Nombre atributo (ej: Color)"
                      value={""}
                      onChange={e => {
                        const nuevoNombre = e.target.value;
                        setVariantes(variantes =>
                          variantes.map((variante, vi) =>
                            vi === idx
                              ? { ...variante, atributos: { [nuevoNombre]: "" } }
                              : variante
                          )
                        );
                      }}
                      className="border rounded px-2 py-1 w-32"
                    />
                    <datalist id="atributos-sugeridos">
                      {atributosSugeridos.map(s => (
                        <option key={s} value={s} />
                      ))}
                    </datalist>
                    <input
                      type="text"
                      list="valores-sugeridos"
                      placeholder="Valor (ej: Fucsia)"
                      value={""}
                      onChange={e => {
                        const nuevoValor = e.target.value;
                        setVariantes(variantes =>
                          variantes.map((variante, vi) =>
                            vi === idx
                              ? { ...variante, atributos: { [""]: nuevoValor } }
                              : variante
                          )
                        );
                      }}
                      className="border rounded px-2 py-1 w-32"
                    />
                    <datalist id="valores-sugeridos">
                      {valoresSugeridos.map(s => (
                        <option key={s} value={s} />
                      ))}
                    </datalist>
                  </div>
                )}
                {/* Stock y quitar variante */}
                <div className="flex gap-2 items-center mt-2">
                  <input
                    type="number"
                    min={0}
                    placeholder="Stock"
                    value={v.stock}
                    onChange={e => {
                      const value = e.target.value;
                      setVariantes(variantes =>
                        variantes.map((variante, vi) =>
                          vi === idx ? { ...variante, stock: Number(value) } : variante
                        )
                      );
                    }}
                    className="border rounded px-2 py-1 w-20"
                  />
                  <button
                    type="button"
                    className="text-red-500 ml-2"
                    onClick={() => setVariantes(variantes => variantes.filter((_, vi) => vi !== idx))}
                  >
                    Quitar variante
                  </button>
                </div>
              </div>
            ))}
            <button
              type="button"
              className="bg-blue-100 text-blue-700 px-3 py-1 rounded mt-2"
              onClick={() => setVariantes([...variantes, { atributos: {}, stock: 0 }])}
            >
              + Añadir variante
            </button>
          </div>

          {/* SOLO al crear: subir imágenes igual que ImagenesProducto */}
          {!productoId && (
            <div className="mb-6">
              <h3 className="font-semibold mb-2">Imágenes del producto</h3>
              <div className="flex flex-wrap gap-4 mt-2 items-end">
                {files.map((f, i) => (
                  <div key={i} className="relative border rounded-lg p-2 bg-white shadow transition">
                    <img
                      src={URL.createObjectURL(f.file)}
                      alt={f.file.name}
                      className="w-32 h-32 object-cover rounded mb-2"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="principal"
                        checked={!!f.principal}
                        onChange={() => {
                          setFiles(files =>
                            files.map((img, idx) => ({
                              ...img,
                              principal: idx === i
                            }))
                          );
                        }}
                        title="Marcar como principal"
                      />
                      <span className="text-xs font-semibold text-blue-600">
                        {f.principal ? "Principal" : ""}
                      </span>
                    </div>
                    <div className="text-xs text-gray-700">{f.file.name}</div>
                    <button
                      type="button"
                      className="absolute top-1 right-1 text-red-500 hover:text-red-700 text-xs"
                      onClick={() => setFiles(files => files.filter((_, idx) => idx !== i))}
                      title="Eliminar imagen"
                    >
                      ×
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="border-2 border-dashed border-blue-400 bg-blue-50 hover:bg-blue-100 text-blue-600 flex flex-col items-center justify-center rounded-lg w-32 h-32 transition cursor-pointer"
                  title="Agregar imágenes"
                  onClick={() => setOpenUpload(true)}
                  style={{ minWidth: 128, minHeight: 128 }}
                >
                  <FaPlus size={32} />
                  <span className="text-xs mt-2">Agregar</span>
                </button>
              </div>
              {/* Modal para subir imágenes */}
              <Dialog open={openUpload} onClose={() => setOpenUpload(false)} className="relative z-50">
                <div className="fixed inset-0 flex w-screen items-center justify-center p-4 bg-black/70">
                  <DialogPanel className="relative max-w-lg w-full bg-white rounded-lg shadow-xl p-6 flex flex-col items-center">
                    <h4 className="font-bold text-lg mb-4">Agregar imágenes</h4>
                    <div
                      {...getRootProps()}
                      className={`border-2 border-dashed rounded-lg p-6 mb-4 flex flex-col items-center justify-center cursor-pointer transition ${
                        isDragActive ? "border-blue-500 bg-blue-50" : "border-gray-300"
                      }`}
                    >
                      <input {...getInputProps()} />
                      {isDragActive ? (
                        <p className="text-blue-600">Suelta las imágenes aquí...</p>
                      ) : files.length > 0 ? (
                        <ul className="text-sm text-gray-700">
                          {files.map((file, i) => (
                            <li key={i}>{file.name}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-gray-500">Arrastra imágenes aquí o haz clic para seleccionar</p>
                      )}
                    </div>
                    <div className="flex gap-2 justify-end">
                      <button
                        type="button"
                        className="px-4 py-2 rounded bg-gray-200 hover:bg-gray-300 text-gray-700"
                        onClick={() => setOpenUpload(false)}
                        disabled={uploading}
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        className="px-4 py-2 rounded bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60"
                        onClick={() => {
                          setOpenUpload(false);
                          // Si quieres limpiar archivos temporales del modal, hazlo aquí
                        }}
                        disabled={uploading || !files.length}
                      >
                        Listo
                      </button>
                    </div>
                  </DialogPanel>
                </div>
              </Dialog>
            </div>
          )}

          <div className="flex gap-2 justify-end mt-6">
            <button
              type="button"
              className="bg-gradient-to-r from-gray-300 to-gray-400 text-gray-800 px-6 py-2 rounded-xl font-semibold shadow hover:from-gray-400 hover:to-gray-500 transition"
              onClick={onCancel}
              disabled={saving}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="bg-gradient-to-r from-blue-500 to-pink-500 text-white px-8 py-2 rounded-xl font-bold shadow-lg hover:from-blue-600 hover:to-pink-600 transition"
              disabled={saving}
            >
              {saving ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};