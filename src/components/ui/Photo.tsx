import type { ComponentPropsWithoutRef } from 'react';
import type { Picture } from '@/content/images';

type Props = Omit<ComponentPropsWithoutRef<'img'>, 'src' | 'srcSet' | 'width' | 'height'> & {
  picture: Picture;
  alt: string;
  /** Width on the screen, so the browser can choose the right file. */
  sizes: string;
};

/** A prepared picture in several widths. It loads shortly before it comes into view, see motion/core/images.ts. */
export function Photo({ picture, alt, sizes, ...rest }: Props) {
  const [largest] = picture;
  return (
    <img
      {...rest}
      alt={alt}
      sizes={sizes}
      srcSet={picture.map(({ src, width }) => `${src} ${width}w`).join(', ')}
      src={largest.src}
      width={largest.width}
      height={largest.height}
      loading="lazy"
      decoding="async"
    />
  );
}
