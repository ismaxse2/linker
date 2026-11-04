import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Button } from './button';
import { Modal } from './modal';
import { Select } from './select';
const options = [
  { value: 'BODY', label: 'Body' },
  { value: 'HEADING', label: 'Heading' },
];
const meta = {
  title: 'Shared/Select',
  component: Select,
  tags: ['autodocs'],
  args: { 'aria-label': 'Variant', options },
  decorators: [
    (Story) => (
      <div className="w-72">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: 'centered' },
} satisfies Meta<typeof Select>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Ghost: Story = { args: { variant: 'ghost' } };
export const WithAction: Story = {
  args: {
    variant: 'ghost',
    action: { label: 'Create card', onClick: () => {} },
  },
};
export const Disabled: Story = { args: { disabled: true } };
export const Placeholder: Story = { args: { placeholder: 'Choose a variant' } };
export const EmptyValue: Story = {
  args: {
    options: [{ value: '', label: 'None' }, ...options],
    defaultValue: '',
  },
};
export const DisabledOption: Story = {
  args: {
    options: [
      options[0],
      { value: 'DISABLED', label: 'Unavailable', disabled: true },
      options[1],
    ],
  },
};
export const LongList: Story = {
  args: {
    options: Array.from({ length: 30 }, (_, i) => ({
      value: String(i),
      label: `Option ${i + 1}`,
    })),
  },
};
export const Controlled: Story = {
  render: function ControlledStory(args) {
    const [value, setValue] = useState('BODY');
    return (
      <>
        <Select {...args} value={value} onValueChange={setValue} />
        <p>Selected: {value}</p>
      </>
    );
  },
};
export const FormReset: Story = {
  render: function FormStory(args) {
    const [result, setResult] = useState('');
    return (
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          setResult(String(new FormData(e.currentTarget).get('variant')));
        }}
      >
        <Select {...args} name="variant" />
        <Button type="reset">Reset</Button>
        <Button type="submit">Submit</Button>
        <p>Value: {result}</p>
      </form>
    );
  },
};
export const InsideModal: Story = {
  render: function ModalStory(args) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Open modal</Button>
        <Modal
          open={open}
          onClose={() => setOpen(false)}
          title="Select example"
        >
          <label htmlFor="modal-select">Variant</label>
          <Select {...args} id="modal-select" />
          <Button className="mt-3">Next field</Button>
        </Modal>
      </>
    );
  },
};
