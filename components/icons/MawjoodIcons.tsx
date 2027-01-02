import type { SVGProps } from "react";
import type { IconName } from "@/lib/nav";

export type IconProps = SVGProps<SVGSVGElement>;

export function OverviewIcon(props: IconProps) {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M3.33333 2.5H7.5C7.96024 2.5 8.33333 2.8731 8.33333 3.33333V9.16667C8.33333 9.6269 7.96024 10 7.5 10H3.33333C2.8731 10 2.5 9.6269 2.5 9.16667V3.33333C2.5 2.8731 2.8731 2.5 3.33333 2.5Z"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.5 2.5H16.6667C17.1269 2.5 17.5 2.8731 17.5 3.33333V5.83333C17.5 6.29357 17.1269 6.66667 16.6667 6.66667H12.5C12.0398 6.66667 11.6667 6.29357 11.6667 5.83333V3.33333C11.6667 2.8731 12.0398 2.5 12.5 2.5Z"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.5 10H16.6667C17.1269 10 17.5 10.3731 17.5 10.8333V16.6667C17.5 17.1269 17.1269 17.5 16.6667 17.5H12.5C12.0398 17.5 11.6667 17.1269 11.6667 16.6667V10.8333C11.6667 10.3731 12.0398 10 12.5 10Z"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3.33333 13.3333H7.5C7.96024 13.3333 8.33333 13.7064 8.33333 14.1667V16.6667C8.33333 17.1269 7.96024 17.5 7.5 17.5H3.33333C2.8731 17.5 2.5 17.1269 2.5 16.6667V14.1667C2.5 13.7064 2.8731 13.3333 3.33333 13.3333Z"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BoxIcon(props: IconProps) {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M17.5 6.66667C17.4997 6.3744 17.4225 6.08734 17.2763 5.8343C17.13 5.58126 16.9198 5.37114 16.6667 5.225L10.8333 1.89167C10.58 1.74539 10.2926 1.66838 10 1.66838C9.70744 1.66838 9.42003 1.74539 9.16667 1.89167L3.33333 5.225C3.08022 5.37114 2.86998 5.58126 2.72372 5.8343C2.57745 6.08734 2.5003 6.3744 2.5 6.66667V13.3333C2.5003 13.6256 2.57745 13.9127 2.72372 14.1657C2.86998 14.4187 3.08022 14.6289 3.33333 14.775L9.16667 18.1083C9.42003 18.2546 9.70744 18.3316 10 18.3316C10.2926 18.3316 10.58 18.2546 10.8333 18.1083L16.6667 14.775C16.9198 14.6289 17.13 14.4187 17.2763 14.1657C17.4225 13.9127 17.4997 13.6256 17.5 13.3333V6.66667Z"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M2.75 5.83333L10 10L17.25 5.83333"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10 18.3333V10"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function UploadIcon(props: IconProps) {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M10 2.5V12.5"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14.1667 6.66667L10 2.5L5.83333 6.66667"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M17.5 12.5V15.8333C17.5 16.2754 17.3244 16.6993 17.0118 17.0118C16.6993 17.3244 16.2754 17.5 15.8333 17.5H4.16667C3.72464 17.5 3.30072 17.3244 2.98816 17.0118C2.67559 16.6993 2.5 16.2754 2.5 15.8333V12.5"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ReqIcon(props: IconProps) {
  return (
    <svg
      width={18.3333}
      height={18.3333}
      viewBox="0 0 18.3333 18.3333"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M6.875 1.52778H11.4583C11.8802 1.52778 12.2222 1.86978 12.2222 2.29167V3.81944C12.2222 4.24133 11.8802 4.58333 11.4583 4.58333H6.875C6.45311 4.58333 6.11111 4.24133 6.11111 3.81944V2.29167C6.11111 1.86978 6.45311 1.52778 6.875 1.52778Z"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.2222 3.05556H13.75C14.1552 3.05556 14.5438 3.21652 14.8303 3.50303C15.1168 3.78955 15.2778 4.17814 15.2778 4.58333V15.2778C15.2778 15.683 15.1168 16.0716 14.8303 16.3581C14.5438 16.6446 14.1552 16.8056 13.75 16.8056H4.58333C4.17814 16.8056 3.78955 16.6446 3.50303 16.3581C3.21652 16.0716 3.05556 15.683 3.05556 15.2778V4.58333C3.05556 4.17814 3.21652 3.78955 3.50303 3.50303C3.78955 3.21652 4.17814 3.05556 4.58333 3.05556H6.11111M6.875 10.6944H11.4583M9.16667 12.9861V8.40278"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function StoreIcon(props: IconProps) {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M3.33333 8.33333V16.6667C3.33333 16.8877 3.42113 17.0996 3.57741 17.2559C3.73369 17.4122 3.94565 17.5 4.16667 17.5H15.8333C16.0543 17.5 16.2663 17.4122 16.4226 17.2559C16.5789 17.0996 16.6667 16.8877 16.6667 16.6667V8.33333"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M2.5 7.5L4.16667 2.5H15.8333L17.5 7.5C17.5 8.16304 17.2366 8.79893 16.7678 9.26777C16.2989 9.73661 15.663 10 15 10C14.337 10 13.7011 9.73661 13.2322 9.26777C12.7634 8.79893 12.5 8.16304 12.5 7.5C12.5 8.16304 12.2366 8.79893 11.7678 9.26777C11.2989 9.73661 10.663 10 10 10C9.33696 10 8.70107 9.73661 8.23223 9.26777C7.76339 8.79893 7.5 8.16304 7.5 7.5C7.5 8.16304 7.23661 8.79893 6.76777 9.26777C6.29893 9.73661 5.66304 10 5 10C4.33696 10 3.70107 9.73661 3.23223 9.26777C2.76339 8.79893 2.5 8.16304 2.5 7.5Z"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8.33333 17.5V12.5H11.6667V17.5"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BellIcon(props: IconProps) {
  return (
    <svg
      width={18.3333}
      height={18.3333}
      viewBox="0 0 18.3333 18.3333"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M7.84343 16.0417C7.97752 16.2739 8.17038 16.4667 8.40263 16.6008C8.63487 16.7349 8.89831 16.8055 9.16648 16.8055C9.43465 16.8055 9.69809 16.7349 9.93034 16.6008C10.1626 16.4667 10.3554 16.2739 10.4895 16.0417M2.49162 11.7074C2.39183 11.8167 2.32597 11.9528 2.30207 12.0989C2.27816 12.245 2.29723 12.3949 2.35695 12.5304C2.41668 12.6659 2.51449 12.7811 2.63848 12.862C2.76248 12.9429 2.90731 12.986 3.05537 12.9861H15.2776C15.4256 12.9862 15.5705 12.9432 15.6946 12.8624C15.8186 12.7817 15.9166 12.6666 15.9765 12.5312C16.0364 12.3958 16.0556 12.246 16.0319 12.0998C16.0082 11.9537 15.9425 11.8176 15.8429 11.7081C14.8269 10.6608 13.7498 9.54785 13.7498 6.11111C13.7498 4.89554 13.2669 3.72975 12.4074 2.87021C11.5478 2.01066 10.3821 1.52778 9.16648 1.52778C7.95091 1.52778 6.78512 2.01066 5.92558 2.87021C5.06603 3.72975 4.58315 4.89554 4.58315 6.11111C4.58315 9.54785 3.5053 10.6608 2.49162 11.7074Z"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SettingsIcon(props: IconProps) {
  return (
    <svg
      width={18.3333}
      height={18.3333}
      viewBox="0 0 18.3333 18.3333"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M11.4583 9.16667C11.4583 10.4323 10.4323 11.4583 9.16667 11.4583C7.90101 11.4583 6.875 10.4323 6.875 9.16667C6.875 7.90101 7.90101 6.875 9.16667 6.875C10.4323 6.875 11.4583 7.90101 11.4583 9.16667Z"
        stroke="currentColor"
        strokeWidth={1.83333}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.16667 1.52778V3.81944M9.16667 14.5139V16.8056M1.52778 9.16667H3.81944M14.5139 9.16667H16.8056M3.74306 3.74306L5.34722 5.34722M12.9861 12.9861L14.5903 14.5903M14.5903 3.74306L12.9861 5.34722M5.34722 12.9861L3.74306 14.5903"
        stroke="currentColor"
        strokeWidth={1.83333}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LogoutIcon(props: IconProps) {
  return (
    <svg
      width={18.3333}
      height={18.3333}
      viewBox="0 0 18.3333 18.3333"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M6.875 16.0417H3.81944C3.41425 16.0417 3.02566 15.8807 2.73914 15.5942C2.45263 15.3077 2.29167 14.9191 2.29167 14.5139V3.81944C2.29167 3.41425 2.45263 3.02566 2.73914 2.73914C3.02566 2.45263 3.41425 2.29167 3.81944 2.29167H6.875M12.2222 5.34722L16.0417 9.16667L12.2222 12.9861M16.0417 9.16667H6.875"
        stroke="currentColor"
        strokeWidth={1.83333}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PanelIcon(props: IconProps) {
  return (
    <svg
      width={22}
      height={22}
      viewBox="0 0 22 22"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M4.58333 2.75H17.4167C18.4292 2.75 19.25 3.57081 19.25 4.58333V17.4167C19.25 18.4292 18.4292 19.25 17.4167 19.25H4.58333C3.57081 19.25 2.75 18.4292 2.75 17.4167V4.58333C2.75 3.57081 3.57081 2.75 4.58333 2.75Z"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M13.75 2.75V19.25"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7.33333 8.25L10.0833 11L7.33333 13.75"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <svg
      width={22}
      height={22}
      viewBox="0 0 22 22"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M3.66667 5.5H18.3333"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3.66667 11H18.3333"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3.66667 16.5H18.3333"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DownIcon(props: IconProps) {
  return (
    <svg
      width={22}
      height={22}
      viewBox="0 0 22 22"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M5.5 8.25L11 13.75L16.5 8.25"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MoonIcon(props: IconProps) {
  return (
    <svg
      width={20}
      height={20}
      viewBox="12 12 20 20"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M22 14.5C21.0054 15.4946 20.4467 16.8435 20.4467 18.25C20.4467 19.6565 21.0054 21.0054 22 22C22.9946 22.9946 24.3435 23.5533 25.75 23.5533C27.1565 23.5533 28.5054 22.9946 29.5 22C29.5 23.4834 29.0601 24.9334 28.236 26.1668C27.4119 27.4001 26.2406 28.3614 24.8701 28.9291C23.4997 29.4968 21.9917 29.6453 20.5368 29.3559C19.082 29.0665 17.7456 28.3522 16.6967 27.3033C15.6478 26.2544 14.9335 24.918 14.6441 23.4632C14.3547 22.0083 14.5032 20.5003 15.0709 19.1299C15.6386 17.7594 16.5999 16.5881 17.8332 15.764C19.0666 14.9399 20.5166 14.5 22 14.5Z"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SunIcon(props: IconProps) {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <circle
        cx={10}
        cy={10}
        r={3.5}
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10 2.5V4.16667M10 15.8333V17.5M4.6967 4.6967L5.87521 5.87521M14.1248 14.1248L15.3033 15.3033M2.5 10H4.16667M15.8333 10H17.5M4.6967 15.3033L5.87521 14.1248M14.1248 5.87521L15.3033 4.6967"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function EditIcon(props: IconProps) {
  return (
    <svg
      width={18.3333}
      height={18.3333}
      viewBox="0 0 18.3333 18.3333"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M12.9861 2.29167C13.1867 2.09104 13.4249 1.93189 13.6871 1.82331C13.9492 1.71473 14.2302 1.65884 14.5139 1.65884C14.7976 1.65884 15.0786 1.71473 15.3407 1.82331C15.6029 1.93189 15.841 2.09104 16.0417 2.29167C16.2423 2.4923 16.4014 2.73048 16.51 2.99262C16.6186 3.25475 16.6745 3.53571 16.6745 3.81944C16.6745 4.10318 16.6186 4.38414 16.51 4.64627C16.4014 4.90841 16.2423 5.14659 16.0417 5.34722L5.72917 15.6597L1.52778 16.8056L2.67361 12.6042L12.9861 2.29167Z"
        stroke="currentColor"
        strokeWidth={1.83333}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function UsersIcon(props: IconProps) {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M13.3333 17.5V15.8333C13.3333 14.9493 12.9821 14.1014 12.357 13.4763C11.7319 12.8512 10.8841 12.5 10 12.5H5C4.11595 12.5 3.2681 12.8512 2.64298 13.4763C2.01786 14.1014 1.66667 14.9493 1.66667 15.8333V17.5"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10.8333 5.83333C10.8333 7.67428 9.34095 9.16667 7.5 9.16667C5.65905 9.16667 4.16667 7.67428 4.16667 5.83333C4.16667 3.99238 5.65905 2.5 7.5 2.5C9.34095 2.5 10.8333 3.99238 10.8333 5.83333Z"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M18.3333 17.5V15.8333C18.3328 15.0948 18.087 14.3773 17.6345 13.7936C17.182 13.2099 16.5484 12.793 15.8333 12.6083"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M13.3333 2.60833C14.0503 2.79192 14.6859 3.20892 15.1397 3.79359C15.5935 4.37827 15.8399 5.09736 15.8399 5.8375C15.8399 6.57764 15.5935 7.29673 15.1397 7.88141C14.6859 8.46608 14.0503 8.88308 13.3333 9.06667"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CameraIcon(props: IconProps) {
  return (
    <svg
      width={18.3333}
      height={18.3333}
      viewBox="0 0 18.3333 18.3333"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M11.0764 3.05556H7.25695L5.34722 5.34722H3.05556C2.65036 5.34722 2.26177 5.50818 1.97525 5.7947C1.68874 6.08121 1.52778 6.46981 1.52778 6.875V13.75C1.52778 14.1552 1.68874 14.5438 1.97525 14.8303C2.26177 15.1168 2.65036 15.2778 3.05556 15.2778H15.2778C15.683 15.2778 16.0716 15.1168 16.3581 14.8303C16.6446 14.5438 16.8056 14.1552 16.8056 13.75V6.875C16.8056 6.46981 16.6446 6.08121 16.3581 5.7947C16.0716 5.50818 15.683 5.34722 15.2778 5.34722H12.9861L11.0764 3.05556Z"
        stroke="currentColor"
        strokeWidth={1.83333}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M11.4583 9.93056C11.4583 11.1962 10.4323 12.2222 9.16667 12.2222C7.90101 12.2222 6.875 11.1962 6.875 9.93056C6.875 8.6649 7.90101 7.63889 9.16667 7.63889C10.4323 7.63889 11.4583 8.6649 11.4583 9.93056Z"
        stroke="currentColor"
        strokeWidth={1.83333}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FlagIcon(props: IconProps) {
  return (
    <svg
      width={18.3333}
      height={18.3333}
      viewBox="0 0 18.3333 18.3333"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M3.05556 16.8054V2.29152C6.11111 -0.000142045 9.16667 4.58319 12.2222 2.29152V10.6943C9.16667 12.986 6.11111 8.40264 3.05556 10.6943"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PinIcon(props: IconProps) {
  return (
    <svg
      width={18.3333}
      height={18.3333}
      viewBox="0 0 18.3333 18.3333"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M15.2778 7.63889C15.2778 11.453 11.0466 15.4252 9.625 16.6528C9.49277 16.7519 9.33195 16.8056 9.16667 16.8056C9.00138 16.8056 8.84056 16.7519 8.70833 16.6528C7.2875 15.4306 3.05556 11.4583 3.05556 7.63889C3.05556 6.01812 3.6994 4.46374 4.84546 3.31768C5.99151 2.17163 7.5459 1.52778 9.16667 1.52778C10.7874 1.52778 12.3418 2.17163 13.4879 3.31768C14.6339 4.46374 15.2778 6.01812 15.2778 7.63889Z"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M11.4583 7.63889C11.4583 8.90454 10.4323 9.93056 9.16667 9.93056C7.90101 9.93056 6.875 8.90454 6.875 7.63889C6.875 6.37324 7.90101 5.34722 9.16667 5.34722C10.4323 5.34722 11.4583 6.37324 11.4583 7.63889Z"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function UserIcon(props: IconProps) {
  return (
    <svg
      width={18.3333}
      height={18.3333}
      viewBox="0 0 18.3333 18.3333"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M12.9861 6.11111C12.9861 8.22053 11.2761 9.93056 9.16667 9.93056C7.05725 9.93056 5.34722 8.22053 5.34722 6.11111C5.34722 4.00169 7.05725 2.29167 9.16667 2.29167C11.2761 2.29167 12.9861 4.00169 12.9861 6.11111Z"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.2778 16.0417C15.2778 14.4209 14.6339 12.8665 13.4879 11.7205C12.3418 10.5744 10.7874 9.93056 9.16667 9.93056C7.5459 9.93056 5.99152 10.5744 4.84546 11.7205C3.6994 12.8665 3.05556 14.4209 3.05556 16.0417"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function RulesIcon(props: IconProps) {
  return (
    <svg
      width={18.3333}
      height={18.3333}
      viewBox="0 0 18.3333 18.3333"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M11.4583 1.52778H4.58333C4.17814 1.52778 3.78955 1.68874 3.50303 1.97525C3.21652 2.26177 3.05556 2.65036 3.05556 3.05556V15.2778C3.05556 15.683 3.21652 16.0716 3.50303 16.3581C3.78955 16.6446 4.17814 16.8056 4.58333 16.8056H13.75C14.1552 16.8056 14.5438 16.6446 14.8303 16.3581C15.1168 16.0716 15.2778 15.683 15.2778 15.2778V5.34722L11.4583 1.52778Z"
        stroke="currentColor"
        strokeWidth={1.83333}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10.6944 1.52778V4.58333C10.6944 4.98853 10.8554 5.37712 11.1419 5.66364C11.4284 5.95015 11.817 6.11111 12.2222 6.11111H15.2778M7.63889 6.875H6.11111M12.2222 9.93056H6.11111M12.2222 12.9861H6.11111"
        stroke="currentColor"
        strokeWidth={1.83333}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ClockIcon(props: IconProps) {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M17.5 10C17.5 14.1421 14.1421 17.5 10 17.5C5.85786 17.5 2.5 14.1421 2.5 10C2.5 5.85786 5.85786 2.5 10 2.5C14.1421 2.5 17.5 5.85786 17.5 10Z"
        stroke="currentColor"
        strokeWidth={2}
      />
      <path
        d="M10 5.83333V10L12.5 11.6667"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ShieldIcon(props: IconProps) {
  return (
    <svg
      width={18.3333}
      height={18.3333}
      viewBox="0 0 18.3333 18.3333"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M15.2778 9.93055C15.2778 13.75 12.6042 15.6597 9.39583 16.8056C9.24666 16.8525 9.08668 16.8525 8.9375 16.8056C5.72917 15.6597 3.05556 13.75 3.05556 9.93055V4.58333C3.05556 4.38073 3.13604 4.18644 3.27929 4.04318C3.42255 3.89992 3.61685 3.81944 3.81944 3.81944C5.34722 3.81944 7.25695 2.90277 8.63195 1.75694C8.78247 1.63276 8.97153 1.56484 9.16667 1.56484C9.36181 1.56484 9.55086 1.63276 9.70139 1.75694C11.0764 2.90277 12.9861 3.81944 14.5139 3.81944C14.7165 3.81944 14.9108 3.89992 15.054 4.04318C15.1973 4.18644 15.2778 4.38073 15.2778 4.58333V9.93055Z"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.875 9.16667L8.40278 10.6944L11.4583 7.63889"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LoaderIcon(props: IconProps) {
  return (
    <svg
      width={18.3333}
      height={18.3333}
      viewBox="0 0 18.3333 18.3333"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M16.0417 9.16663C16.0416 10.6185 15.5819 12.033 14.7285 13.2075C13.8751 14.3821 12.6717 15.2563 11.2909 15.7049C9.91015 16.1535 8.42279 16.1534 7.04202 15.7048C5.66125 15.2561 4.45796 14.3818 3.60461 13.2072C2.75126 12.0327 2.29166 10.6181 2.29167 9.16624C2.29168 7.71441 2.7513 6.29984 3.60467 5.12528C4.45804 3.95071 5.66134 3.07646 7.04211 2.6278C8.42289 2.17914 9.91025 2.17912 11.291 2.62774"
        stroke="currentColor"
        strokeWidth={1.375}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CheckCircleIcon(props: IconProps) {
  return (
    <svg
      width={14}
      height={14}
      viewBox="0 0 12.8333 12.8333"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M11.7639 6.41667C11.7639 9.36986 9.36986 11.7639 6.41667 11.7639C3.46348 11.7639 1.06944 9.36986 1.06944 6.41667C1.06944 3.46348 3.46348 1.06944 6.41667 1.06944C9.36986 1.06944 11.7639 3.46348 11.7639 6.41667Z"
        stroke="currentColor"
        strokeWidth={1.83333}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.8125 6.41667L5.88194 7.48611L8.02083 5.34722"
        stroke="currentColor"
        strokeWidth={1.83333}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ClockSmallIcon(props: IconProps) {
  return (
    <svg
      width={14}
      height={14}
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M12.25 7C12.25 9.89949 9.89949 12.25 7 12.25C4.1005 12.25 1.75 9.89949 1.75 7C1.75 4.1005 4.1005 1.75 7 1.75C9.89949 1.75 12.25 4.1005 12.25 7Z"
        stroke="currentColor"
        strokeWidth={2}
      />
      <path
        d="M7 4.08333V7L8.75 8.16667"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function InfoIcon(props: IconProps) {
  return (
    <svg
      width={14}
      height={14}
      viewBox="0 0 12.8333 12.8333"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M11.7639 6.41667C11.7639 9.36986 9.36985 11.7639 6.41666 11.7639C3.46347 11.7639 1.06944 9.36986 1.06944 6.41667C1.06944 3.46348 3.46347 1.06944 6.41666 1.06944C9.36985 1.06944 11.7639 3.46348 11.7639 6.41667Z"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.41667 8.55556V6.41667"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.41667 4.27778H6.42153"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function XIcon(props: IconProps) {
  return (
    <svg
      width={14}
      height={14}
      viewBox="0 0 12.8333 12.8333"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M9.625 3.20833L3.20833 9.625"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3.20833 3.20833L9.625 9.625"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <svg
      width={14}
      height={14}
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M11.6667 3.5L5.25 9.91667L2.33333 7"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FileIcon(props: IconProps) {
  return (
    <svg
      width={24}
      height={24}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 2V8H20"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TrashIcon(props: IconProps) {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M2.5 5H17.5"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.8333 5V16.6667C15.8333 17.5 15 18.3333 14.1667 18.3333H5.83333C5 18.3333 4.16667 17.5 4.16667 16.6667V5"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.66667 5V3.33333C6.66667 2.5 7.5 1.66667 8.33333 1.66667H11.6667C12.5 1.66667 13.3333 2.5 13.3333 3.33333V5"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LockIcon(props: IconProps) {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <rect
        x={3.33333}
        y={9.16667}
        width={13.3333}
        height={8.33333}
        rx={2}
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.66667 9.16667V5.83333C6.66667 4.94928 7.01786 4.10143 7.64298 3.47631C8.2681 2.85119 9.11595 2.5 10 2.5C10.8841 2.5 11.7319 2.85119 12.357 3.47631C12.9821 4.10143 13.3333 4.94928 13.3333 5.83333V9.16667"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PhoneIcon(props: IconProps) {
  return (
    <svg
      width={18}
      height={18}
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M16.5 12.69V14.94C16.5008 15.1489 16.458 15.3556 16.3744 15.547C16.2907 15.7384 16.168 15.9102 16.014 16.0514C15.8601 16.1926 15.6784 16.3001 15.4805 16.367C15.2827 16.4339 15.073 16.4588 14.865 16.44C12.5571 16.1892 10.3402 15.4006 8.3925 14.1375C6.58037 12.986 5.044 11.4496 3.8925 9.6375C2.62498 7.6809 1.83618 5.45324 1.59 3.135C1.57126 2.9276 1.59591 2.71857 1.66238 2.52122C1.72884 2.32387 1.83568 2.14252 1.97607 1.98871C2.11647 1.83491 2.28735 1.71203 2.47784 1.62789C2.66833 1.54375 2.87425 1.5002 3.0825 1.5H5.3325C5.69648 1.49642 6.04934 1.62531 6.32532 1.86265C6.6013 2.09999 6.78156 2.42959 6.8325 2.79C6.92747 3.51005 7.10359 4.21704 7.3575 4.8975C7.45841 5.16594 7.48025 5.45769 7.42043 5.73816C7.36061 6.01864 7.22165 6.27608 7.02 6.48L6.0675 7.4325C7.13517 9.31016 8.68984 10.8648 10.5675 11.9325L11.52 10.98C11.7239 10.7784 11.9814 10.6394 12.2618 10.5796C12.5423 10.5198 12.8341 10.5416 13.1025 10.6425C13.783 10.8964 14.4899 11.0725 15.21 11.1675C15.5743 11.2189 15.907 11.4024 16.1449 11.6831C16.3827 11.9638 16.5091 12.3222 16.5 12.69Z"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AlertIcon(props: IconProps) {
  return (
    <svg
      width={14}
      height={14}
      viewBox="0 0 12.8333 12.8333"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M11.7639 6.41667C11.7639 9.36986 9.36986 11.7639 6.41667 11.7639C3.46348 11.7639 1.06944 9.36986 1.06944 6.41667C1.06944 3.46348 3.46348 1.06944 6.41667 1.06944C9.36986 1.06944 11.7639 3.46348 11.7639 6.41667Z"
        stroke="currentColor"
        strokeWidth={1.83333}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.41667 4.27778V6.41667M6.41667 8.55556H6.42201"
        stroke="currentColor"
        strokeWidth={1.83333}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HeartIcon(props: IconProps) {
  return (
    <svg
      width={22}
      height={22}
      viewBox="0 0 22 22"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M17.4167 12.8333C18.7825 11.495 20.1667 9.89083 20.1667 7.79167C20.1667 6.45453 19.6355 5.17217 18.69 4.22667C17.7445 3.28117 16.4621 2.75 15.125 2.75C13.5117 2.75 12.375 3.20833 11 4.58333C9.625 3.20833 8.48833 2.75 6.875 2.75C5.53787 2.75 4.2555 3.28117 3.31 4.22667C2.36451 5.17217 1.83333 6.45453 1.83333 7.79167C1.83333 9.9 3.20833 11.5042 4.58333 12.8333L11 19.25L17.4167 12.8333Z"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SearchIcon(props: IconProps) {
  return (
    <svg
      width={22}
      height={22}
      viewBox="0 0 22 22"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M17.4167 10.0833C17.4167 14.1334 14.1334 17.4167 10.0833 17.4167C6.03325 17.4167 2.75 14.1334 2.75 10.0833C2.75 6.03325 6.03325 2.75 10.0833 2.75C14.1334 2.75 17.4167 6.03325 17.4167 10.0833Z"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M19.2502 19.25L15.3085 15.3083"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function WifiOffIcon(props: IconProps) {
  return (
    <svg
      width={22}
      height={22}
      viewBox="0 0 22 22"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M11 18.3333H11.0083"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7.79168 15.06C8.64844 14.2202 9.80031 13.7498 11 13.7498C12.1997 13.7498 13.3516 14.2202 14.2083 15.06"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.58332 11.7874C5.88318 10.5131 7.53298 9.65471 9.32249 9.32153"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M17.4168 11.7874C16.8649 11.2463 16.2467 10.7772 15.5771 10.3913"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M1.83332 8.085C2.96687 7.07124 4.26074 6.25254 5.66224 5.66225"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M20.1666 8.08492C18.7684 6.83442 17.1292 5.88322 15.3497 5.28985C13.5702 4.69648 11.6881 4.47349 9.81927 4.63459"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M1.83332 1.83333L20.1667 20.1667"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function EyeIcon(props: IconProps) {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M1.66667 10C1.66667 10 4.54545 4.16667 10 4.16667C15.4545 4.16667 18.3333 10 18.3333 10C18.3333 10 15.4545 15.8333 10 15.8333C4.54545 15.8333 1.66667 10 1.66667 10Z"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={10}
        cy={10}
        r={2.5}
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function EyeOffIcon(props: IconProps) {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <path
        d="M8.23333 4.36667C8.80702 4.23143 9.39464 4.16429 10 4.16667C15.4545 4.16667 18.3333 10 18.3333 10C17.8275 10.9463 17.2242 11.8371 16.5333 12.6583M11.7667 11.7667C11.5378 12.0123 11.2618 12.2093 10.9551 12.3459C10.6484 12.4825 10.3173 12.5559 9.98156 12.5619C9.64585 12.5678 9.31236 12.5061 9.00101 12.3804C8.68967 12.2547 8.40687 12.0676 8.16948 11.8302C7.93209 11.5928 7.74494 11.31 7.61926 10.9987C7.49358 10.6873 7.43192 10.3538 7.43784 10.0181C7.44377 9.68242 7.51714 9.35133 7.65375 9.04463C7.79036 8.73793 7.98739 8.46192 8.23333 8.23333M14.95 14.95C13.5255 16.0358 11.7909 16.6373 10 16.6667C4.54545 16.6667 1.66667 10.8333 1.66667 10.8333C2.70324 8.90158 4.14095 7.21384 5.88333 5.88333L14.95 14.95Z"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M2.5 2.5L17.5 17.5"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ImageIcon(props: IconProps) {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <rect
        x={2.5}
        y={2.5}
        width={15}
        height={15}
        rx={2}
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={7.5}
        cy={7.5}
        r={1.5}
        stroke="currentColor"
        strokeWidth={1.65}
      />
      <path
        d="M17.5 12.5L14.2 9.2C13.6 8.6 12.6 8.6 12 9.2L4.2 17"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MoreHorizontalIcon(props: IconProps) {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <circle cx={4.5} cy={10} r={1.4} fill="currentColor" />
      <circle cx={10} cy={10} r={1.4} fill="currentColor" />
      <circle cx={15.5} cy={10} r={1.4} fill="currentColor" />
    </svg>
  );
}

export function GlobeIcon(props: IconProps) {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <circle
        cx={10}
        cy={10}
        r={7.5}
        stroke="currentColor"
        strokeWidth={1.65}
      />
      <path
        d="M2.5 10H17.5"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
      />
      <path
        d="M10 2.5C12 4.6 13.1 7.2 13.1 10C13.1 12.8 12 15.4 10 17.5C8 15.4 6.9 12.8 6.9 10C6.9 7.2 8 4.6 10 2.5Z"
        stroke="currentColor"
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const iconRegistry: Record<IconName, (props: IconProps) => React.ReactNode> = {
  overview: (props) => <OverviewIcon {...props} />,
  box: (props) => <BoxIcon {...props} />,
  upload: (props) => <UploadIcon {...props} />,
  req: (props) => <ReqIcon {...props} />,
  store: (props) => <StoreIcon {...props} />,
  bell: (props) => <BellIcon {...props} />,
  settings: (props) => <SettingsIcon {...props} />,
  logout: (props) => <LogoutIcon {...props} />,
  edit: (props) => <EditIcon {...props} />,
  users: (props) => <UsersIcon {...props} />,
  camera: (props) => <CameraIcon {...props} />,
  flag: (props) => <FlagIcon {...props} />,
  pin: (props) => <PinIcon {...props} />,
  user: (props) => <UserIcon {...props} />,
  rules: (props) => <RulesIcon {...props} />,
  clock: (props) => <ClockIcon {...props} />,
};

export function NavIcon({
  name,
  className,
}: {
  name: IconName;
  className?: string;
}) {
  return (
    <span className="inline-flex size-5 shrink-0 items-center justify-center">
      {iconRegistry[name]({ className })}
    </span>
  );
}
