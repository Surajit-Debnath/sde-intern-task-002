import { type ReactNode, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  children: ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
  title: string
  busy?: boolean
}

const sizes = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
}

export default function Modal({
  isOpen,
  onClose,
  children,
  size = 'md',
  title,
  busy = false,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog || !isOpen) return

    dialog.showModal()

    const previousOverflow = document.body.style.overflow

    document.body.style.overflow = 'hidden'

    return () => {
      dialog.close()
      document.body.style.overflow = previousOverflow
    }
  }, [isOpen])

  if (!isOpen) return null

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault()

        if (!busy) {
          onClose()
        }
      }}
      className={`
        fixed inset-0 m-auto
        max-h-[90dvh]
        w-[calc(100%-2rem)]
        ${sizes[size]}
        overflow-y-auto
        rounded-2xl
        border-0
        bg-white
        p-0
        shadow-2xl
        backdrop:bg-slate-900/50
        backdrop:backdrop-blur-sm
      `}
    >
      {children}
    </dialog>,
    document.body,
  )
}
