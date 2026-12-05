import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import Logo from './Logo';
import styles from './PageHeader.module.scss';

// The logo, on every page's header: it leads home (the user's identity).
// On a phone, the mark alone.
const homeLink = (
  <Link to="/" className={styles.logoLink} aria-label="Communities: home">
    <Logo height="2.25rem" markOnlyBelow="640px" />
  </Link>
);

export interface ActionButton {
  icon: React.ComponentType<{ size?: number }>;
  label: string;
  onClick: () => void;
  title?: string;
  variant?: 'default' | 'logout';
}

export interface PageHeaderProps {
  // Top row configuration
  showBackButton?: boolean;
  backButtonText?: string;
  onBackClick?: () => void;
  actionButtons?: ActionButton[];
  
  // Bottom row configuration
  title: string;
  subtitle?: string;
  rightLabel?: React.ReactNode;
  
  // Layout configuration
  layout?: 'two-row' | 'single-row';
}

const PageHeader: React.FC<PageHeaderProps> = ({
  showBackButton = false,
  backButtonText = 'Back',
  onBackClick,
  actionButtons = [],
  title,
  subtitle,
  rightLabel,
  layout = 'two-row'
}) => {
  if (layout === 'single-row') {
    return (
      <div className={styles.header}>
        <div className={`${styles.headerLeft} ${styles.singleRowLayout}`}>
          {homeLink}
          {showBackButton && onBackClick && (
            <button onClick={onBackClick} className={styles.backButton}>
              <ArrowLeft size={16} />
              {backButtonText}
            </button>
          )}
          <div className={styles.info}>
            <div className={styles.titleRow}>
              <h1>{title}</h1>
              {rightLabel}
            </div>
            {subtitle && <p>{subtitle}</p>}
          </div>
          {actionButtons.length > 0 && (
            <div className={styles.headerActions}>
              {actionButtons.map((button, index) => (
                <button
                  key={index}
                  className={`${styles.actionButton} ${button.variant === 'logout' ? styles.logoutButton : ''}`}
                  onClick={button.onClick}
                  title={button.title || button.label}
                >
                  <button.icon size={18} />
                  <span>{button.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.header}>
      <div className={styles.headerTop}>
        <div className={styles.topLeft}>
          {homeLink}
          {showBackButton && onBackClick && (
            <button onClick={onBackClick} className={styles.backButton}>
              <ArrowLeft size={16} />
              {backButtonText}
            </button>
          )}
        </div>
        {actionButtons.length > 0 && (
          <div className={styles.headerActions}>
            {actionButtons.map((button, index) => (
              <button
                key={index}
                className={`${styles.actionButton} ${button.variant === 'logout' ? styles.logoutButton : ''}`}
                onClick={button.onClick}
                title={button.title || button.label}
              >
                <button.icon size={18} />
                <span>{button.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className={styles.headerBottom}>
        <div className={styles.info}>
          <div className={styles.titleRow}>
            <h1>{title}</h1>
            {rightLabel}
          </div>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>
    </div>
  );
};

export default PageHeader;
