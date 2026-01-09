"""
Streamlit App for Testing Palm Recognition Service (robust version)

Features:
- Client-side conversion of uploaded image to JPEG (to avoid TIFF decoding issues)
- File size checks and warnings for tiny uploads
- Auto-retry with conversion when server returns decoding errors
- Shows full server error JSON for debugging
"""

import streamlit as st
import requests
import json
from PIL import Image
import io
import mimetypes
import time

# Configuration
BASE_URL = "http://localhost:5003"
DEFAULT_USER_ID = "test_user"
DEFAULT_THRESHOLD = 0.78
TINY_FILE_THRESHOLD = 1000  # bytes: warn/fail if uploaded file smaller than this

# -------------------------
# Utilities
# -------------------------
def guess_mime_from_name(name: str) -> str:
    mime, _ = mimetypes.guess_type(name)
    return mime or "application/octet-stream"

def prepare_file_bytes(uploaded_file, force_convert_to_jpeg: bool = False):
    """
    Take a Streamlit UploadedFile and return (filename, bytesio, mime).
    If force_convert_to_jpeg is True, convert the image to JPEG bytes first.
    """
    # uploaded_file is an io.BytesIO-like with attributes: name, type, size, read()
    raw = uploaded_file.read()
    filename = getattr(uploaded_file, "name", "upload")
    mime = guess_mime_from_name(filename)

    # If caller requests conversion or input is TIFF/TIF, convert to JPEG client-side
    ext = filename.split(".")[-1].lower() if "." in filename else ""
    needs_conversion = force_convert_to_jpeg or ext in ("tif", "tiff") or mime in ("image/tiff",)

    if not needs_conversion:
        return filename, io.BytesIO(raw), mime

    # Attempt client-side conversion via PIL (best-effort)
    try:
        buf = io.BytesIO(raw)
        buf.seek(0)
        img = Image.open(buf)
        # convert to RGB and save as JPEG into BytesIO
        rgb = img.convert("RGB")
        out = io.BytesIO()
        out.name = filename.rsplit(".", 1)[0] + ".jpg"
        rgb.save(out, format="JPEG", quality=95)
        out.seek(0)
        return out.name, out, "image/jpeg"
    except Exception as e:
        # On conversion failure return original bytes (server will produce better diagnostic)
        return filename, io.BytesIO(raw), mime

# -------------------------
# Network functions
# -------------------------
def check_server_health(base_url=BASE_URL):
    """Check if the server is running and healthy."""
    try:
        response = requests.get(f"{base_url}/health", timeout=5)
        if response.status_code == 200:
            return True, response.json()
        return False, None
    except requests.exceptions.ConnectionError:
        return False, None
    except Exception:
        return False, None

def enroll_palm(user_id: str, uploaded_file, metadata: dict = None, base_url=BASE_URL):
    """
    Enroll a palm image.
    Returns (success: bool, response: dict|None, error: str|None)
    """
    try:
        # Basic sanity checks
        if uploaded_file is None:
            return False, None, "No file provided"
        if uploaded_file.size < TINY_FILE_THRESHOLD:
            # still attempt, but warn the user
            return False, None, f"Uploaded file appears very small ({uploaded_file.size} bytes). Please check your file."

        # First attempt: send the raw bytes with correct guessed mime
        filename, fileobj, mime = prepare_file_bytes(uploaded_file, force_convert_to_jpeg=False)
        files = {"image": (filename, fileobj, mime)}
        data = {"user_id": user_id}
        if metadata:
            data["metadata"] = json.dumps(metadata)

        resp = requests.post(f"{base_url}/enroll", files=files, data=data, timeout=30)
        # Rewind fileobj if needed
        try:
            fileobj.seek(0)
        except Exception:
            pass

        if resp.status_code == 200:
            return True, resp.json(), None

        # If server returned error, inspect it for decoding issues and try a single convert+retry
        try:
            err_json = resp.json()
            err_msg = err_json.get("error", "") if isinstance(err_json, dict) else str(err_json)
        except Exception:
            err_json = None
            err_msg = resp.text[:500]

        # Common indicators of decoding issues (from server diagnostics)
        decoding_indicators = [
            "cannot identify image file",
            "cv2.imdecode returned None",
            "Uploaded file appears too small",
            "Unable to decode uploaded image",
            "PIL error"
        ]
        if any(ind in (err_msg or "").lower() for ind in decoding_indicators):
            # Try one conversion to JPEG and retry
            filename2, fileobj2, mime2 = prepare_file_bytes(uploaded_file, force_convert_to_jpeg=True)
            files2 = {"image": (filename2, fileobj2, mime2)}
            resp2 = requests.post(f"{base_url}/enroll", files=files2, data=data, timeout=30)
            try:
                fileobj2.seek(0)
            except Exception:
                pass
            if resp2.status_code == 200:
                return True, resp2.json(), None
            else:
                try:
                    return False, None, resp2.json().get("error", resp2.text[:500])
                except Exception:
                    return False, None, resp2.text[:500]

        # Otherwise, return first error
        if err_json:
            return False, None, err_json.get("error", str(err_json))
        return False, None, f"Status {resp.status_code}: {resp.text[:500]}"

    except requests.exceptions.ConnectionError:
        return False, None, "Cannot connect to server. Make sure the service is running."
    except requests.exceptions.Timeout:
        return False, None, "Request timed out. The server may be processing."
    except Exception as e:
        return False, None, f"Error: {str(e)}"

def verify_palm(user_id: str, uploaded_file, threshold: float, base_url=BASE_URL):
    """
    Verify a palm image.
    Returns (success: bool, response: dict|None, error: str|None)
    """
    try:
        if uploaded_file is None:
            return False, None, "No file provided"
        if uploaded_file.size < TINY_FILE_THRESHOLD:
            return False, None, f"Uploaded file appears very small ({uploaded_file.size} bytes). Please check your file."

        # Prepare file (no conversion first)
        filename, fileobj, mime = prepare_file_bytes(uploaded_file, force_convert_to_jpeg=False)
        files = {"image": (filename, fileobj, mime)}
        data = {"user_id": user_id, "threshold": str(threshold)}

        resp = requests.post(f"{base_url}/verify", files=files, data=data, timeout=30)
        try:
            fileobj.seek(0)
        except Exception:
            pass

        if resp.status_code == 200:
            return True, resp.json(), None

        # If decoding errors, try convert+retry
        try:
            err_json = resp.json()
            err_msg = err_json.get("error", "") if isinstance(err_json, dict) else str(err_json)
        except Exception:
            err_json = None
            err_msg = resp.text[:500]

        decoding_indicators = [
            "cannot identify image file",
            "cv2.imdecode returned None",
            "Uploaded file appears too small",
            "Unable to decode uploaded image",
            "PIL error"
        ]
        if any(ind in (err_msg or "").lower() for ind in decoding_indicators):
            filename2, fileobj2, mime2 = prepare_file_bytes(uploaded_file, force_convert_to_jpeg=True)
            files2 = {"image": (filename2, fileobj2, mime2)}
            resp2 = requests.post(f"{base_url}/verify", files=files2, data=data, timeout=30)
            try:
                fileobj2.seek(0)
            except Exception:
                pass
            if resp2.status_code == 200:
                return True, resp2.json(), None
            else:
                try:
                    return False, None, resp2.json().get("error", resp2.text[:500])
                except Exception:
                    return False, None, resp2.text[:500]

        if err_json:
            return False, None, err_json.get("error", str(err_json))
        return False, None, f"Status {resp.status_code}: {resp.text[:500]}"

    except requests.exceptions.ConnectionError:
        return False, None, "Cannot connect to server. Make sure the service is running."
    except requests.exceptions.Timeout:
        return False, None, "Request timed out. The server may be processing."
    except Exception as e:
        return False, None, f"Error: {str(e)}"

def identify_palm(uploaded_file, threshold: float, base_url=BASE_URL):
    """
    Identify a user by palm image (1:N identification, no user_id required).
    Returns (success: bool, response: dict|None, error: str|None)
    """
    try:
        if uploaded_file is None:
            return False, None, "No file provided"
        if uploaded_file.size < TINY_FILE_THRESHOLD:
            return False, None, f"Uploaded file appears very small ({uploaded_file.size} bytes). Please check your file."

        # Prepare file (no conversion first)
        filename, fileobj, mime = prepare_file_bytes(uploaded_file, force_convert_to_jpeg=False)
        files = {"image": (filename, fileobj, mime)}
        data = {"threshold": str(threshold)}

        resp = requests.post(f"{base_url}/identify", files=files, data=data, timeout=30)
        try:
            fileobj.seek(0)
        except Exception:
            pass

        if resp.status_code == 200:
            return True, resp.json(), None

        # If decoding errors, try convert+retry
        try:
            err_json = resp.json()
            err_msg = err_json.get("error", "") if isinstance(err_json, dict) else str(err_json)
        except Exception:
            err_json = None
            err_msg = resp.text[:500]

        decoding_indicators = [
            "cannot identify image file",
            "cv2.imdecode returned None",
            "Uploaded file appears too small",
            "Unable to decode uploaded image",
            "PIL error"
        ]
        if any(ind in (err_msg or "").lower() for ind in decoding_indicators):
            filename2, fileobj2, mime2 = prepare_file_bytes(uploaded_file, force_convert_to_jpeg=True)
            files2 = {"image": (filename2, fileobj2, mime2)}
            resp2 = requests.post(f"{base_url}/identify", files=files2, data=data, timeout=30)
            try:
                fileobj2.seek(0)
            except Exception:
                pass
            if resp2.status_code == 200:
                return True, resp2.json(), None
            else:
                try:
                    return False, None, resp2.json().get("error", resp2.text[:500])
                except Exception:
                    return False, None, resp2.text[:500]

        if err_json:
            return False, None, err_json.get("error", str(err_json))
        return False, None, f"Status {resp.status_code}: {resp.text[:500]}"

    except requests.exceptions.ConnectionError:
        return False, None, "Cannot connect to server. Make sure the service is running."
    except requests.exceptions.Timeout:
        return False, None, "Request timed out. The server may be processing."
    except Exception as e:
        return False, None, f"Error: {str(e)}"

# -------------------------
# Streamlit UI
# -------------------------
def main():
    st.set_page_config(page_title="Palm Recognition Service Tester", page_icon="🖐️", layout="wide")
    st.title("🖐️ Palm Recognition Service Tester")
    st.markdown("Test the palm recognition API endpoints: `/enroll`, `/verify`, and `/identify`")

    # Sidebar config
    st.sidebar.header("Configuration")
    base_url = st.sidebar.text_input("Base URL", value=BASE_URL)

    if 'current_base_url' not in st.session_state:
        st.session_state.current_base_url = base_url
    if base_url != st.session_state.current_base_url:
        st.session_state.current_base_url = base_url

    # Server status
    st.sidebar.header("Server Status")
    server_healthy, health_data = check_server_health(st.session_state.current_base_url)
    if server_healthy:
        st.sidebar.success("✅ Server Online")
        if health_data:
            st.sidebar.json(health_data)
    else:
        st.sidebar.error("❌ Server Offline")
        st.sidebar.warning(f"Make sure the service is running on {st.session_state.current_base_url}")
        st.warning("⚠️ **Server is not reachable.** Please start the palm_service and refresh this page.")

    tab1, tab2, tab3 = st.tabs(["📝 Enroll", "🔍 Verify", "🔎 Identify"])

    # ---------- ENROLL ----------
    with tab1:
        st.header("Enroll Palm Image")
        col1, col2 = st.columns([1, 1])

        with col1:
            user_id = st.text_input("User ID", value=DEFAULT_USER_ID, key="enroll_user_id")
            uploaded_file = st.file_uploader("Choose a palm image", type=['jpg', 'jpeg', 'png', 'tiff', 'tif'], key="enroll_image")
            st.write("Optional metadata")
            meta_src = st.text_input("Source", key="meta_source")
            meta_qual = st.text_input("Quality", key="meta_quality")
            metadata = {}
            if meta_src:
                metadata['source'] = meta_src
            if meta_qual:
                metadata['quality'] = meta_qual

        with col2:
            if uploaded_file is not None:
                # preview
                try:
                    image = Image.open(uploaded_file)
                    st.image(image, caption="Uploaded Image Preview", use_container_width=True)
                except Exception:
                    st.warning("Could not render preview for this file type.")
                st.info(f"**File:** {uploaded_file.name}")
                st.info(f"**Size:** {uploaded_file.size} bytes")
                st.info(f"**Type:** {getattr(uploaded_file, 'type', 'unknown')}")

        if st.button("🚀 Enroll", type="primary"):
            if not uploaded_file:
                st.error("Please upload an image first.")
            elif not user_id:
                st.error("Please enter a User ID.")
            else:
                # Ensure we re-read the uploaded file from start for network call:
                uploaded_file.seek(0)
                with st.spinner("Enrolling palm image..."):
                    success, response, error = enroll_palm(user_id=user_id, uploaded_file=uploaded_file, metadata=metadata or None, base_url=st.session_state.current_base_url)

                if success:
                    st.success("✅ Enrollment Successful!")
                    st.json(response)
                    if 'enroll_id' in response:
                        st.info(f"**Enrollment ID:** {response['enroll_id']}")
                    if 'image_path' in response:
                        st.info(f"**Image Path:** {response['image_path']}")
                else:
                    st.error(f"❌ Enrollment Failed: {error}")
                    st.markdown("---")
                    st.caption("If this looks like an image-decoding error, try re-saving the image as JPEG/PNG and re-uploading.")
                    # Show raw server json if any
                    try:
                        parsed = json.loads(error) if isinstance(error, str) else error
                        st.json(parsed)
                    except Exception:
                        pass

        with st.expander("ℹ️ How to use"):
            st.markdown("""
            1. Enter a **User ID** (e.g., "user123")
            2. Upload a **palm image** (JPG, JPEG, PNG, TIFF)
            3. Optionally add metadata (source, quality)
            4. Click **Enroll**
            
            If you get a decoding error, try re-saving the image as PNG/JPEG and try again.
            """)

    # ---------- VERIFY ----------
    with tab2:
        st.header("Verify Palm Image")
        col1, col2 = st.columns([1, 1])

        with col1:
            user_id_v = st.text_input("User ID", value=DEFAULT_USER_ID, key="verify_user_id")
            threshold = st.slider("Similarity Threshold", 0.0, 1.0, value=DEFAULT_THRESHOLD, step=0.01)
            uploaded_file_v = st.file_uploader("Choose a palm image", type=['jpg', 'jpeg', 'png', 'tiff', 'tif'], key="verify_image")

        with col2:
            if uploaded_file_v is not None:
                try:
                    image = Image.open(uploaded_file_v)
                    st.image(image, caption="Probe Image Preview", use_container_width=True)
                except Exception:
                    st.warning("Could not render preview for this file type.")
                st.info(f"**File:** {uploaded_file_v.name}")
                st.info(f"**Size:** {uploaded_file_v.size} bytes")
                st.info(f"**Threshold:** {threshold:.2f}")

        if st.button("🔍 Verify", type="primary"):
            if not uploaded_file_v:
                st.error("Please upload an image first.")
            elif not user_id_v:
                st.error("Please enter a User ID.")
            else:
                uploaded_file_v.seek(0)
                with st.spinner("Verifying palm image..."):
                    success, response, error = verify_palm(user_id=user_id_v, uploaded_file=uploaded_file_v, threshold=threshold, base_url=st.session_state.current_base_url)

                if success:
                    match = response.get('match', False)
                    best_score = response.get('best_score', 0.0)
                    if match:
                        st.success(f"✅ MATCH FOUND (Score: {best_score:.4f})")
                        st.balloons()
                    else:
                        st.warning(f"⚠️ No Match (Best score: {best_score:.4f} < Threshold: {threshold:.2f})")
                    st.json(response)
                    if response.get('matched_enroll_id'):
                        st.info(f"**Matched Enrollment ID:** {response['matched_enroll_id']}")
                    if response.get('matched_image_path'):
                        st.info(f"**Matched Image Path:** {response['matched_image_path']}")
                else:
                    st.error(f"❌ Verification Failed: {error}")
                    try:
                        parsed = json.loads(error) if isinstance(error, str) else error
                        st.json(parsed)
                    except Exception:
                        pass

        with st.expander("ℹ️ How to use"):
            st.markdown("""
            1. Enter the **User ID** to verify against.
            2. Set the **Similarity Threshold** (0.75-0.85 recommended).
            3. Upload a **probe palm image** and click **Verify**.
            """)

    # ---------- IDENTIFY ----------
    with tab3:
        st.header("Identify User by Palm Image")
        st.info("🔎 This performs 1:N identification - no user_id required. The system will search all enrolled palms to find the best match.")
        
        col1, col2 = st.columns([1, 1])

        with col1:
            threshold_i = st.slider("Similarity Threshold", 0.0, 1.0, value=DEFAULT_THRESHOLD, step=0.01, key="identify_threshold")
            uploaded_file_i = st.file_uploader("Choose a palm image", type=['jpg', 'jpeg', 'png', 'tiff', 'tif'], key="identify_image")

        with col2:
            if uploaded_file_i is not None:
                try:
                    image = Image.open(uploaded_file_i)
                    st.image(image, caption="Query Image Preview", use_container_width=True)
                except Exception:
                    st.warning("Could not render preview for this file type.")
                st.info(f"**File:** {uploaded_file_i.name}")
                st.info(f"**Size:** {uploaded_file_i.size} bytes")
                st.info(f"**Threshold:** {threshold_i:.2f}")

        if st.button("🔎 Identify User", type="primary", key="identify_button"):
            if not uploaded_file_i:
                st.error("Please upload an image first.")
            else:
                uploaded_file_i.seek(0)
                with st.spinner("Searching all enrolled palms..."):
                    success, response, error = identify_palm(uploaded_file=uploaded_file_i, threshold=threshold_i, base_url=st.session_state.current_base_url)

                if success:
                    identified = response.get('identified', False)
                    confidence = response.get('confidence', 0.0)
                    user_id = response.get('user_id')
                    
                    if identified:
                        st.success(f"✅ USER IDENTIFIED: **{user_id}** (Confidence: {confidence:.4f})")
                        st.balloons()
                    else:
                        st.warning(f"⚠️ No Match Found (Best confidence: {confidence:.4f} < Threshold: {threshold_i:.2f})")
                        if 'reason' in response:
                            st.info(f"Reason: {response['reason']}")
                    
                    st.json(response)
                    
                    if response.get('enroll_id'):
                        st.info(f"**Matched Enrollment ID:** {response['enroll_id']}")
                    if response.get('image_path'):
                        st.info(f"**Matched Image Path:** {response['image_path']}")
                else:
                    st.error(f"❌ Identification Failed: {error}")
                    try:
                        parsed = json.loads(error) if isinstance(error, str) else error
                        st.json(parsed)
                    except Exception:
                        pass

        with st.expander("ℹ️ How to use"):
            st.markdown("""
            1. Set the **Similarity Threshold** (0.75-0.85 recommended).
            2. Upload a **palm image** to identify.
            3. Click **Identify User**.
            4. The system will compare against **all enrolled palms** and return the best match if it exceeds the threshold.
            
            **Use Case:** This is perfect for PalmPOS payment scenarios where you don't know the customer's user_id in advance.
            """)

    # Footer
    st.markdown("---")
    st.markdown(f"<div style='text-align:center;color:gray'>Palm Recognition Service Tester | Base URL: {st.session_state.current_base_url}</div>", unsafe_allow_html=True)

if __name__ == "__main__":
    main()
