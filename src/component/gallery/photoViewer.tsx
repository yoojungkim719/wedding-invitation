import {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react"
import { createPortal } from "react-dom"
import ArrowLeft from "../../icons/angle-left-sm.svg?react"
import { ModalContext } from "../modal/context"

/**
 * 사진 크게 보기 컴포넌트의 Props 타입 정의
 */
type PhotoViewerProps = {
  /** 표시할 이미지 목록 */
  images: string[]
  /** 처음에 보여줄 사진의 인덱스 */
  initialIdx: number
  /** 보고 있는 사진이 바뀔 때 호출되는 함수 */
  onChange: (idx: number) => void
  /** 닫기를 요청할 때 호출되는 함수 */
  onClose: () => void
}

/**
 * 사진을 화면 전체에 크게 보여주는 컴포넌트입니다.
 * 좌우로 밀거나 화살표를 눌러 다른 사진으로 이동할 수 있습니다.
 *
 * @param {PhotoViewerProps} props - 사진 크게 보기 설정 속성
 * @returns {JSX.Element | null} 전체 화면 사진 보기
 */
export const PhotoViewer = ({
  images,
  initialIdx,
  onChange,
  onClose,
}: PhotoViewerProps) => {
  const { wrapperRef } = useContext(ModalContext)
  const listRef = useRef<HTMLDivElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const [idx, setIdx] = useState(initialIdx)
  const initialIdxRef = useRef(initialIdx)

  // 처음 열릴 때 선택한 사진 위치로 바로 이동
  useLayoutEffect(() => {
    const list = listRef.current
    if (list) list.scrollLeft = list.clientWidth * initialIdxRef.current
    closeButtonRef.current?.focus({ preventScroll: true })
  }, [])

  /**
   * 이전/다음 사진으로 이동 (양 끝에서는 반대쪽 끝으로 이동)
   */
  const moveBy = useCallback(
    (step: number) => {
      const list = listRef.current
      if (!list) return
      const current = Math.round(list.scrollLeft / list.clientWidth)
      const next = (current + step + images.length) % images.length
      list.scrollTo({
        left: list.clientWidth * next,
        behavior: Math.abs(next - current) === 1 ? "smooth" : "auto",
      })
    },
    [images.length],
  )

  // 키보드 지원 (Esc: 닫기, 방향키: 사진 이동)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose()
      } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault()
        moveBy(e.key === "ArrowLeft" ? -1 : 1)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [moveBy, onClose])

  if (!wrapperRef.current) return null

  return createPortal(
    <div
      className="photo-viewer"
      role="dialog"
      aria-modal="true"
      aria-label="사진 크게 보기"
    >
      <div
        className="photo-viewer-list"
        ref={listRef}
        onScroll={(e) => {
          const { scrollLeft, clientWidth } = e.currentTarget
          const next = Math.round(scrollLeft / clientWidth)
          if (next !== idx && next >= 0 && next < images.length) {
            setIdx(next)
            onChange(next)
          }
        }}
      >
        {images.map((image, i) => (
          <div
            className="photo-viewer-item"
            key={i}
            onClick={(e) => {
              // 사진 바깥의 빈 곳을 누르면 닫기
              if (e.target === e.currentTarget) onClose()
            }}
          >
            <img src={image} alt={`갤러리 사진 ${i + 1}`} draggable={false} />
          </div>
        ))}
      </div>

      <div className="photo-viewer-count">
        {idx + 1} / {images.length}
      </div>
      <button
        className="photo-viewer-close"
        ref={closeButtonRef}
        aria-label="닫기"
        onClick={onClose}
      />
      <button
        className="photo-viewer-arrow left"
        aria-label="이전 사진"
        onClick={() => moveBy(-1)}
      >
        <ArrowLeft className="arrow" />
      </button>
      <button
        className="photo-viewer-arrow right"
        aria-label="다음 사진"
        onClick={() => moveBy(1)}
      >
        <ArrowLeft className="arrow" />
      </button>
    </div>,
    wrapperRef.current,
  )
}
